/**
 * Real Client-Side Video Exporter (Zero server uploads!).
 * Primary path: Hardware WebCodecs VideoEncoder + dynamic `mp4-muxer` -> `.mp4` (H.264).
 * Fallback path: `MediaRecorder` (`canvas.captureStream`) -> `.webm`.
 */

import { getTimelineDuration } from '../model/cutlineModel.js';

async function probeH264Config(width, height, fps) {
  if (typeof VideoEncoder === 'undefined' || typeof VideoFrame === 'undefined') {
    return null;
  }
  const candidates = [
    'avc1.42001f',
    'avc1.42E01E',
    'avc1.4d0028',
    'avc1.640028',
  ];
  for (const codec of candidates) {
    try {
      const cfg = {
        codec,
        width,
        height,
        bitrate: Math.round(width * height * fps * 0.14),
        framerate: fps,
      };
      const support = await VideoEncoder.isConfigSupported(cfg);
      if (support.supported) return cfg;
    } catch {
      // Try next profile
    }
  }
  return null;
}

function getExportDims(aspect, preset = '720p') {
  const high = preset === '1080p';
  if (aspect === '9:16') return high ? { width: 1080, height: 1920 } : { width: 720, height: 1280 };
  if (aspect === '1:1') return high ? { width: 1080, height: 1080 } : { width: 720, height: 720 };
  return high ? { width: 1920, height: 1080 } : { width: 1280, height: 720 };
}

export async function exportTimelineVideo({ compositor, state, resolution = '720p', maxSeconds = 6, onProgress }) {
  const { width, height } = getExportDims(state.aspect, resolution);
  const fps = 30;
  const duration = Math.min(maxSeconds, Math.max(2, getTimelineDuration(state)));
  const offCanvas = document.createElement('canvas');
  offCanvas.width = width;
  offCanvas.height = height;

  const h264Config = await probeH264Config(width, height, fps);
  if (h264Config) {
    try {
      const { Muxer, ArrayBufferTarget } = await import('mp4-muxer');
      const target = new ArrayBufferTarget();
      const muxer = new Muxer({
        target,
        video: { codec: 'avc', width, height },
        fastStart: 'in-memory',
      });

      let encError = null;
      const encoder = new VideoEncoder({
        output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
        error: (err) => { encError = err; },
      });
      encoder.configure(h264Config);

      const totalFrames = Math.ceil(duration * fps);
      for (let i = 0; i < totalFrames; i += 1) {
        if (encError) throw encError;
        const t = i / fps;
        compositor.renderToCanvas(offCanvas, state, { cleanFeed: true, time: t, width, height });
        const frame = new VideoFrame(offCanvas, {
          timestamp: Math.round(t * 1_000_000),
          duration: Math.round(1_000_000 / fps),
        });
        encoder.encode(frame, { keyFrame: i % 30 === 0 });
        frame.close();
        if (onProgress && (i % 4 === 0 || i === totalFrames - 1)) {
          onProgress(Math.round(((i + 1) / totalFrames) * 95), `WebCodecs H.264 ${i + 1}/${totalFrames}`);
        }
      }

      await encoder.flush();
      encoder.close();
      muxer.finalize();
      const blob = new Blob([target.buffer], { type: 'video/mp4' });
      if (onProgress) onProgress(100, `MP4 ready (${Math.round(blob.size / 1024)} KB)`);
      return { blob, filename: `cutline-export-${state.aspect.replace(':', 'x')}.mp4`, codec: h264Config.codec, format: 'mp4', sizeBytes: blob.size };
    } catch {
      // Fall through cleanly to MediaRecorder WebM
    }
  }

  // Fallback path: MediaRecorder WebM (real-time capture of clean-feed canvas)
  if (typeof MediaRecorder === 'undefined' || !offCanvas.captureStream) {
    throw new Error('Neither WebCodecs nor MediaRecorder is available in this browser.');
  }
  const mimeType = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'].find((m) =>
    MediaRecorder.isTypeSupported(m)
  ) || 'video/webm';

  const stream = offCanvas.captureStream(fps);
  const recorder = new MediaRecorder(stream, { mimeType });
  const chunks = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };

  const done = new Promise((resolve, reject) => {
    recorder.onerror = (ev) => reject(ev.error || new Error('MediaRecorder error'));
    recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType }));
  });

  recorder.start(250);
  const renderDurMs = Math.min(2500, Math.round(duration * 1000));
  const tStart = performance.now();
  await new Promise((resolve) => {
    const step = () => {
      const elapsed = performance.now() - tStart;
      const ratio = Math.min(1, elapsed / renderDurMs);
      compositor.renderToCanvas(offCanvas, state, { cleanFeed: true, time: ratio * duration, width, height });
      if (onProgress) onProgress(Math.round(ratio * 95), `MediaRecorder WebM ${Math.round(ratio * 100)}%`);
      if (ratio < 1) setTimeout(step, 33);
      else resolve();
    };
    step();
  });
  recorder.stop();
  const blob = await done;
  if (onProgress) onProgress(100, `WebM ready (${Math.round(blob.size / 1024)} KB)`);
  return { blob, filename: `cutline-export-${state.aspect.replace(':', 'x')}.webm`, codec: mimeType, format: 'webm', sizeBytes: blob.size };
}
