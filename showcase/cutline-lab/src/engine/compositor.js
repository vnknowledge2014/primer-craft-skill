/**
 * Real-time WebGL2 Shader Compositor + Canvas2D fallback + Clean-Feed Export +
 * live base64 PNG capture (`capturePreviewPngBase64`) for Gemma4 31B Vision.
 */

import { computeTelemetry, formatTimecode } from '../model/cutlineModel.js';
import { drawProceduralScene, getRuntimeMedia } from './opfsVault.js';

const LUT_MAP = {
  studio: 0,
  archival: 1,
  'teal-orange': 2,
  noir: 3,
  portra: 4,
};

const TRANS_MAP = {
  cut: 0,
  dissolve: 1,
  wipe: 2,
  zoom: 3,
  'dip-black': 4,
};

const VERT_SRC = `#version 300 es
in vec2 a_pos;
out vec2 v_uv;
void main() {
  v_uv = vec2(a_pos.x * 0.5 + 0.5, 1.0 - (a_pos.y * 0.5 + 0.5));
  gl_Position = vec4(a_pos, 0.0, 1.0);
}`;

const FRAG_SRC = `#version 300 es
precision mediump float;
in vec2 v_uv;
uniform sampler2D u_texA;
uniform sampler2D u_texB;
uniform sampler2D u_mask;
uniform int u_lut;
uniform int u_trans;
uniform float u_mix;
uniform float u_exposure;
uniform float u_contrast;
uniform float u_saturation;
uniform float u_vignette;
uniform int u_cutoutMode;
uniform vec3 u_chromaKey;
uniform float u_chromaTol;
uniform float u_scale;
uniform vec2 u_offset;
uniform float u_opacity;
uniform int u_hasMask;
out vec4 outColor;

vec2 transformUv(vec2 uv, float scale, vec2 offset) {
  return (uv - 0.5 - offset) / max(0.2, scale) + 0.5;
}

vec3 applyGrade(vec3 c) {
  c *= pow(2.0, u_exposure);
  c = (c - 0.5) * u_contrast + 0.5;
  float luma = dot(c, vec3(0.299, 0.587, 0.114));
  c = mix(vec3(luma), c, u_saturation);
  if (u_lut == 1) {
    // Archival warm paper tint
    c = vec3(c.r * 1.06 + 0.03, c.g * 1.01 + 0.015, c.b * 0.86);
  } else if (u_lut == 2) {
    // Teal & orange cinematic split
    vec3 shadows = vec3(0.0, 0.11, 0.14);
    vec3 highs = vec3(0.14, 0.06, -0.05);
    c += mix(shadows, highs, smoothstep(0.2, 0.8, luma));
  } else if (u_lut == 3) {
    // Noir high-contrast B&W
    float g = smoothstep(0.08, 0.92, luma);
    c = vec3(g);
  } else if (u_lut == 4) {
    // Portra warm highlights
    c = vec3(c.r * 1.05 + 0.02, c.g * 1.02 + 0.01, c.b * 0.94 + 0.01);
  }
  vec2 d = v_uv - 0.5;
  float vig = 1.0 - smoothstep(0.32, 0.82, length(d)) * u_vignette;
  return clamp(c * vig, 0.0, 1.0);
}

void main() {
  vec2 uv = transformUv(v_uv, u_scale, u_offset);
  vec3 colA = (uv.x >= 0.0 && uv.x <= 1.0 && uv.y >= 0.0 && uv.y <= 1.0)
    ? texture(u_texA, uv).rgb : vec3(0.06, 0.08, 0.12);
  vec3 colB = texture(u_texB, v_uv).rgb;

  vec3 blended = colA;
  if (u_mix > 0.001) {
    if (u_trans == 0) {
      blended = u_mix >= 0.5 ? colB : colA;
    } else if (u_trans == 1) {
      blended = mix(colA, colB, u_mix);
    } else if (u_trans == 2) {
      float edge = smoothstep(u_mix - 0.04, u_mix + 0.04, v_uv.x);
      blended = mix(colB, colA, edge);
    } else if (u_trans == 3) {
      vec2 zUv = transformUv(v_uv, 1.0 + u_mix * 0.35, vec2(0.0));
      vec3 zA = texture(u_texA, clamp(zUv, 0.0, 1.0)).rgb;
      blended = mix(zA, colB, u_mix);
    } else {
      float dip = abs(u_mix * 2.0 - 1.0);
      blended = (u_mix < 0.5 ? colA : colB) * dip;
    }
  }

  vec3 backdrop = mix(vec3(0.08, 0.13, 0.22), vec3(0.18, 0.29, 0.42), v_uv.y);
  if (u_cutoutMode == 1) {
    float dist = distance(blended, u_chromaKey);
    float matte = smoothstep(u_chromaTol * 0.7, u_chromaTol * 1.25, dist);
    blended = mix(backdrop, blended, matte);
  } else if (u_cutoutMode == 2 && u_hasMask == 1) {
    float a = texture(u_mask, v_uv).r;
    blended = mix(backdrop, blended, a);
  }

  vec3 graded = applyGrade(blended) * u_opacity;
  outColor = vec4(graded, 1.0);
}`;

function compileShader(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    gl.deleteShader(s);
    return null;
  }
  return s;
}

export class StudioCompositor {
  constructor() {
    this.srcA = document.createElement('canvas');
    this.srcB = document.createElement('canvas');
    this.glCanvas = document.createElement('canvas');
    this.srcA.width = this.srcB.width = this.glCanvas.width = 640;
    this.srcA.height = this.srcB.height = this.glCanvas.height = 360;
    this.ctxA = this.srcA.getContext('2d');
    this.ctxB = this.srcB.getContext('2d');
    this.maskSource = null;
    this.mode = 'canvas2d';
    this.gl = null;
    this.glTried = false;
  }

  ensureWebGL2() {
    if (this.glTried) return;
    this.glTried = true;
    this.initWebGL2();
  }

  initWebGL2() {
    try {
      const gl = this.glCanvas.getContext('webgl2', { preserveDrawingBuffer: true, premultipliedAlpha: false });
      if (!gl) return;
      const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
      const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
      if (!vs || !fs) return;
      const prog = gl.createProgram();
      gl.attachShader(prog, vs);
      gl.attachShader(prog, fs);
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;

      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(prog, 'a_pos');
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

      const makeTex = () => {
        const tex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 2, 2, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(16));
        return tex;
      };

      this.gl = gl;
      this.prog = prog;
      this.texA = makeTex();
      this.texB = makeTex();
      this.texMask = makeTex();
      this.mode = 'webgl2';
    } catch {
      this.mode = 'canvas2d';
    }
  }

  setAiMask(maskCanvasOrBitmap) {
    this.maskSource = maskCanvasOrBitmap || null;
  }

  drawTrackSource(ctx, w, h, clip, defaultScene, tSec, chromaActive) {
    const media = clip ? getRuntimeMedia(clip.mediaId) : null;
    if (media && media.el && ((media.kind === 'video' && media.el.readyState >= 2) || media.kind === 'image')) {
      ctx.fillStyle = '#0f141e';
      ctx.fillRect(0, 0, w, h);
      const el = media.el;
      const sw = el.videoWidth || el.naturalWidth || w;
      const sh = el.videoHeight || el.naturalHeight || h;
      const scale = Math.max(w / sw, h / sh);
      const dw = sw * scale;
      const dh = sh * scale;
      ctx.drawImage(el, (w - dw) / 2, (h - dh) / 2, dw, dh);
      return;
    }
    drawProceduralScene(ctx, w, h, defaultScene, tSec, chromaActive);
  }

  renderToCanvas(targetCanvas, state, opts = {}) {
    const cleanFeed = Boolean(opts.cleanFeed);
    const tSec = opts.time != null ? opts.time : state.playhead;
    const isVert = state.aspect === '9:16';
    const isSquare = state.aspect === '1:1';
    const outW = opts.width || (isVert ? 360 : isSquare ? 480 : 640);
    const outH = opts.height || (isVert ? 640 : isSquare ? 480 : 360);

    if (targetCanvas.width !== outW || targetCanvas.height !== outH) {
      targetCanvas.width = outW;
      targetCanvas.height = outH;
    }
    if (this.srcA.width !== outW || this.srcA.height !== outH) {
      this.srcA.width = this.srcB.width = this.glCanvas.width = outW;
      this.srcA.height = this.srcB.height = this.glCanvas.height = outH;
    }

    const v1 = state.clips.find((c) => c.trackId === 'V1');
    const v2 = state.clips.find((c) => c.trackId === 'V2');
    const cutAt = v2 ? v2.start : 4.0;
    const td = Math.max(0.1, state.effects.transitionDur || 0.5);
    let mix = 0;
    if (tSec >= cutAt + td * 0.5) mix = 1;
    else if (tSec > cutAt - td * 0.5) mix = (tSec - (cutAt - td * 0.5)) / td;

    const chromaActive = state.effects.cutoutMode === 'chroma';
    this.drawTrackSource(this.ctxA, outW, outH, v1, 'aroll', tSec, chromaActive);
    this.drawTrackSource(this.ctxB, outW, outH, v2, 'broll', tSec, false);

    const tel = computeTelemetry({ ...state, playhead: tSec });
    const ctx = targetCanvas.getContext('2d');

    if (this.mode === 'webgl2' && this.gl) {
      const gl = this.gl;
      gl.viewport(0, 0, outW, outH);
      gl.useProgram(this.prog);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.texA);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.srcA);
      gl.uniform1i(gl.getUniformLocation(this.prog, 'u_texA'), 0);

      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, this.texB);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.srcB);
      gl.uniform1i(gl.getUniformLocation(this.prog, 'u_texB'), 1);

      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, this.texMask);
      if (this.maskSource) {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.maskSource);
      }
      gl.uniform1i(gl.getUniformLocation(this.prog, 'u_mask'), 2);
      gl.uniform1i(gl.getUniformLocation(this.prog, 'u_hasMask'), this.maskSource ? 1 : 0);

      gl.uniform1i(gl.getUniformLocation(this.prog, 'u_lut'), LUT_MAP[state.effects.lut] ?? 0);
      gl.uniform1i(gl.getUniformLocation(this.prog, 'u_trans'), TRANS_MAP[state.effects.transition] ?? 1);
      gl.uniform1f(gl.getUniformLocation(this.prog, 'u_mix'), mix);
      gl.uniform1f(gl.getUniformLocation(this.prog, 'u_exposure'), state.effects.exposure || 0);
      gl.uniform1f(gl.getUniformLocation(this.prog, 'u_contrast'), state.effects.contrast || 1.0);
      gl.uniform1f(gl.getUniformLocation(this.prog, 'u_saturation'), state.effects.saturation ?? 1.0);
      gl.uniform1f(gl.getUniformLocation(this.prog, 'u_vignette'), state.effects.vignette ?? 0.15);
      gl.uniform1i(
        gl.getUniformLocation(this.prog, 'u_cutoutMode'),
        state.effects.cutoutMode === 'chroma' ? 1 : state.effects.cutoutMode === 'ai-matte' ? 2 : 0
      );
      gl.uniform3f(gl.getUniformLocation(this.prog, 'u_chromaKey'), 0x1d / 255, 0x5a / 255, 0x42 / 255);
      gl.uniform1f(gl.getUniformLocation(this.prog, 'u_chromaTol'), state.effects.chromaTolerance || 0.28);
      gl.uniform1f(gl.getUniformLocation(this.prog, 'u_scale'), tel.activeScale);
      gl.uniform2f(gl.getUniformLocation(this.prog, 'u_offset'), state.transform.offsetX || 0, state.transform.offsetY || 0);
      gl.uniform1f(gl.getUniformLocation(this.prog, 'u_opacity'), state.transform.opacity ?? 1.0);

      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      ctx.clearRect(0, 0, outW, outH);
      ctx.drawImage(this.glCanvas, 0, 0, outW, outH);
    } else {
      ctx.clearRect(0, 0, outW, outH);
      ctx.save();
      if (state.effects.lut === 'noir') ctx.filter = 'grayscale(1) contrast(1.25)';
      ctx.globalAlpha = 1 - mix;
      ctx.drawImage(this.srcA, 0, 0, outW, outH);
      ctx.globalAlpha = mix;
      ctx.drawImage(this.srcB, 0, 0, outW, outH);
      ctx.restore();
    }

    // Word-timed karaoke captions (burned into clean-feed export AND preview!)
    const cues = state.captions;
    if (cues && cues.length) {
      const activeIdx = Math.min(cues.length - 1, tel.activeWordIndex);
      const groupStart = Math.floor(activeIdx / 4) * 4;
      const phrase = cues.slice(groupStart, groupStart + 4);
      const fontSize = Math.max(13, Math.round(Math.min(outW, outH) * 0.048));
      ctx.save();
      ctx.font = `700 ${fontSize}px "Barlow", system-ui, sans-serif`;
      ctx.textBaseline = 'middle';
      const joined = phrase.map((w) => w.word).join(' ');
      const totalW = ctx.measureText(joined).width + 24;
      const barH = fontSize + 14;
      const cy = Math.round(outH * state.captionY);
      const bx = Math.round((outW - totalW) / 2);
      ctx.fillStyle = 'rgba(16, 22, 36, 0.84)';
      ctx.beginPath();
      ctx.roundRect(bx, cy - barH / 2, totalW, barH, 6);
      ctx.fill();

      let curX = bx + 12;
      phrase.forEach((cue, i) => {
        const isCurrent = groupStart + i === activeIdx;
        ctx.fillStyle = isCurrent ? '#f2be5c' : '#eef2f7';
        const txt = `${cue.word} `;
        ctx.fillText(txt, curX, cy);
        curX += ctx.measureText(txt).width;
      });
      ctx.restore();
    }

    // Preview-only overlays (excluded from MP4/WebM clean-feed export!)
    if (!cleanFeed) {
      if (tSec < state.deadAirStart) {
        ctx.save();
        ctx.fillStyle = 'rgba(158, 47, 20, 0.34)';
        ctx.fillRect(0, 0, outW, outH);
        ctx.fillStyle = '#eef2f7';
        ctx.font = '700 13px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('DEAD AIR', outW / 2, 46);
        ctx.restore();
      }
      const padX = isVert ? 24 : 36;
      const padTop = isVert ? 42 : 24;
      const padBot = isVert ? 86 : 30;
      ctx.save();
      ctx.strokeStyle = tel.captionInSafeZone ? '#5cd6a0' : '#f08a59';
      ctx.setLineDash([6, 4]);
      ctx.lineWidth = 1.5;
      ctx.strokeRect(padX, padTop, outW - padX * 2, outH - padTop - padBot);
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(16, 22, 36, 0.72)';
      ctx.fillRect(10, 10, 138, 22);
      ctx.fillStyle = '#eef2f7';
      ctx.font = '600 11px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`${state.aspect} · ${formatTimecode(tSec)}`, 16, 25);
      ctx.restore();
    }
  }
}

export function capturePreviewPngBase64(canvas, maxWidth = 512) {
  if (!canvas || !canvas.width || !canvas.height) return null;
  const scale = Math.min(1, maxWidth / canvas.width);
  const tmp = document.createElement('canvas');
  tmp.width = Math.max(16, Math.round(canvas.width * scale));
  tmp.height = Math.max(16, Math.round(canvas.height * scale));
  const ctx = tmp.getContext('2d');
  ctx.drawImage(canvas, 0, 0, tmp.width, tmp.height);
  const dataUrl = tmp.toDataURL('image/png');
  return dataUrl.split(',')[1] || null;
}
