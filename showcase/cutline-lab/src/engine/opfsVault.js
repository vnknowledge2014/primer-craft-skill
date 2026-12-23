/**
 * Browser OPFS (Origin Private File System) Media Vault + Media Metadata Prober +
 * Procedural Demo Footage renderer (zero external downloads, zero server uploads).
 */

const runtimeElements = new Map(); // mediaId -> { kind, el, url, file }

export async function isOpfsAvailable() {
  return Boolean(typeof navigator !== 'undefined' && navigator.storage && typeof navigator.storage.getDirectory === 'function');
}

async function getVaultDir() {
  const root = await navigator.storage.getDirectory();
  return root.getDirectoryHandle('cutline-media-v2', { create: true });
}

export async function listOpfsFiles() {
  if (!(await isOpfsAvailable())) return [];
  try {
    const dir = await getVaultDir();
    const names = [];
    for await (const [name, handle] of dir.entries()) {
      if (handle.kind === 'file') names.push(name);
    }
    return names;
  } catch {
    return [];
  }
}

export function getRuntimeMedia(mediaId) {
  return runtimeElements.get(mediaId) || null;
}

function classifyFile(file) {
  const t = String(file.type || '').toLowerCase();
  const n = String(file.name || '').toLowerCase();
  if (t.startsWith('video/') || /\.(mp4|webm|mov|m4v)$/.test(n)) return 'video';
  if (t.startsWith('audio/') || /\.(mp3|wav|m4a|ogg|aac)$/.test(n)) return 'audio';
  if (t.startsWith('image/') || /\.(png|jpg|jpeg|webp)$/.test(n)) return 'image';
  return 'unknown';
}

function probeMediaElement(kind, url, fileName) {
  return new Promise((resolve) => {
    if (kind === 'image') {
      const img = new Image();
      img.onload = () => resolve({ el: img, width: img.naturalWidth || 1280, height: img.naturalHeight || 720, duration: 5.0, fps: 30 });
      img.onerror = () => resolve({ el: null, width: 1280, height: 720, duration: 5.0, fps: 30 });
      img.src = url;
      return;
    }
    const el = document.createElement(kind === 'audio' ? 'audio' : 'video');
    el.preload = 'metadata';
    el.muted = true;
    el.playsInline = true;
    const done = () => {
      const dur = Number.isFinite(el.duration) && el.duration > 0 ? Math.round(el.duration * 100) / 100 : 6.0;
      resolve({
        el,
        width: el.videoWidth || (kind === 'video' ? 1280 : 0),
        height: el.videoHeight || (kind === 'video' ? 720 : 0),
        duration: dur,
        fps: 30,
      });
    };
    const timer = setTimeout(done, 1500);
    el.onloadedmetadata = () => { clearTimeout(timer); done(); };
    el.onerror = () => { clearTimeout(timer); done(); };
    el.src = url;
    if (!fileName) return;
  });
}

export async function importMediaFile(file) {
  const kind = classifyFile(file);
  if (kind === 'unknown') {
    throw new Error(`Unsupported media type: ${file.name}`);
  }
  const safeName = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
  let source = 'blob';
  let fileForUrl = file;

  if (await isOpfsAvailable()) {
    try {
      const dir = await getVaultDir();
      const fh = await dir.getFileHandle(safeName, { create: true });
      const writable = await fh.createWritable();
      await writable.write(file);
      await writable.close();
      fileForUrl = await fh.getFile();
      source = 'opfs';
    } catch {
      source = 'blob';
    }
  }

  const url = URL.createObjectURL(fileForUrl);
  const id = `med-${safeName.slice(0, 18)}`;
  const meta = await probeMediaElement(kind, url, file.name);
  runtimeElements.set(id, { kind, el: meta.el, url, file: fileForUrl });

  return {
    id,
    name: file.name,
    kind,
    duration: meta.duration,
    width: meta.width,
    height: meta.height,
    fps: meta.fps,
    source,
    sizeBytes: file.size,
  };
}

/**
 * Draws crisp animated procedural studio footage (A-roll speaker scene or B-roll desk scene)
 * onto an offscreen canvas so WebGL2 shaders, chroma key, transitions, and MP4 export work instantly.
 */
export function drawProceduralScene(ctx, width, height, scene, tSec, cutoutGreenBackdrop = false) {
  const isBroll = scene === 'broll';
  ctx.save();

  if (cutoutGreenBackdrop && !isBroll) {
    ctx.fillStyle = '#1d5a42';
    ctx.fillRect(0, 0, width, height);
  } else if (isBroll) {
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, '#162d47');
    grad.addColorStop(1, '#0f1c2e');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
    // Subtle moving editorial grid
    ctx.strokeStyle = 'rgba(124, 180, 255, 0.14)';
    ctx.lineWidth = 1;
    const shift = (tSec * 24) % 48;
    for (let x = -48 + shift; x < width + 48; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    // B-roll editing desk bars
    const bx = width * 0.16;
    const by = height * 0.24;
    const bw = width * 0.68;
    const bh = height * 0.42;
    ctx.fillStyle = '#1f3a59';
    ctx.fillRect(bx, by, bw, bh);
    ctx.strokeStyle = '#7cb4ff';
    ctx.lineWidth = 2;
    ctx.strokeRect(bx, by, bw, bh);
    // Animated timeline waveform bars
    for (let i = 0; i < 14; i += 1) {
      const p = 0.25 + 0.7 * Math.abs(Math.sin(tSec * 2.8 + i * 0.6));
      const rx = bx + 20 + i * ((bw - 40) / 14);
      const barH = bh * 0.52 * p;
      ctx.fillStyle = i % 3 === 0 ? '#f08a59' : '#5cd6a0';
      ctx.fillRect(rx, by + bh * 0.78 - barH, (bw - 64) / 16, barH);
    }
  } else {
    // Warm studio A-roll room
    const grad = ctx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0, '#2a3345');
    grad.addColorStop(1, '#1a202c');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
    // Soft key light halo
    const rg = ctx.createRadialGradient(width * 0.5, height * 0.36, 12, width * 0.5, height * 0.4, width * 0.45);
    rg.addColorStop(0, 'rgba(240, 180, 120, 0.25)');
    rg.addColorStop(1, 'rgba(240, 180, 120, 0)');
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, width, height);
    // Background studio acoustic slats
    ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
    for (let x = width * 0.08; x < width * 0.92; x += width * 0.07) {
      ctx.fillRect(x, height * 0.08, width * 0.025, height * 0.84);
    }
  }

  // Subject silhouette (subtle breathing motion so video export has genuine motion!)
  const cx = width * 0.5 + Math.sin(tSec * 0.9) * width * 0.015;
  const cy = height * 0.44 + Math.cos(tSec * 1.4) * height * 0.008;
  const unit = Math.min(width, height);

  if (!isBroll) {
    // Shoulders
    ctx.fillStyle = '#d96b43';
    ctx.beginPath();
    ctx.ellipse(cx, cy + unit * 0.24, unit * 0.21, unit * 0.16, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(cx - unit * 0.21, cy + unit * 0.24, unit * 0.42, unit * 0.16);
    // Neck & head
    ctx.fillStyle = '#edd5b8';
    ctx.fillRect(cx - unit * 0.045, cy + unit * 0.04, unit * 0.09, unit * 0.09);
    ctx.beginPath();
    ctx.arc(cx, cy - unit * 0.02, unit * 0.115, 0, Math.PI * 2);
    ctx.fill();
    // Minimalist eyes + subtle speaking mouth
    ctx.fillStyle = '#1e222b';
    ctx.beginPath();
    ctx.arc(cx - unit * 0.04, cy - unit * 0.03, unit * 0.012, 0, Math.PI * 2);
    ctx.arc(cx + unit * 0.04, cy - unit * 0.03, unit * 0.012, 0, Math.PI * 2);
    ctx.fill();
    const mouthH = unit * (0.008 + 0.015 * Math.abs(Math.sin(tSec * 9.0)));
    ctx.beginPath();
    ctx.ellipse(cx, cy + unit * 0.025, unit * 0.028, mouthH, 0, 0, Math.PI * 2);
    ctx.fill();
    // Desk mic boom
    ctx.fillStyle = '#111621';
    ctx.fillRect(cx - unit * 0.19, cy + unit * 0.16, unit * 0.055, unit * 0.11);
    ctx.fillStyle = '#9e2f14';
    ctx.fillRect(cx - unit * 0.18, cy + unit * 0.18, unit * 0.035, unit * 0.008);
  }

  // Subtle scene timestamp marker baked into source clip
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.font = `600 ${Math.max(11, Math.round(unit * 0.032))}px "JetBrains Mono", monospace`;
  ctx.textAlign = 'left';
  ctx.fillText(isBroll ? `B-ROLL · ${tSec.toFixed(2)}s` : `A-ROLL · ${tSec.toFixed(2)}s`, 18, height - 18);
  ctx.restore();
}
