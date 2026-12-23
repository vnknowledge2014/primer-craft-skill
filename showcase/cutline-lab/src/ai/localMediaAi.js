/**
 * Strictly lazy-loaded Local AI Media (Mốc 2):
 * - Whisper STT word-timed auto-captions (`Xenova/whisper-tiny`)
 * - ONNX background cutout (`Xenova/modnet` / segmentation fallback)
 *
 * `@huggingface/transformers` is NEVER statically imported — zero impact on initial page load.
 */

let whisperPipe = null;
let cutoutPipe = null;

async function pickDevice() {
  if (typeof navigator !== 'undefined' && 'gpu' in navigator) {
    try {
      const adapter = await navigator.gpu.requestAdapter();
      if (adapter) return 'webgpu';
    } catch {
      // Fallback to WASM
    }
  }
  return 'wasm';
}

export async function runLocalWhisperCaptions({ audioBuffer, onProgress }) {
  onProgress?.('loading runtime…');
  const { pipeline } = await import('@huggingface/transformers');
  const device = await pickDevice();
  onProgress?.(`loading Whisper (${device})…`);

  if (!whisperPipe) {
    whisperPipe = await pipeline('automatic-speech-recognition', 'Xenova/whisper-tiny.en', {
      device,
    });
  }

  onProgress?.('transcribing word timestamps…');
  const pcm = audioBuffer ? audioBuffer.getChannelData(0) : new Float32Array(16000);
  const out = await whisperPipe(pcm, { return_timestamps: 'word', chunk_length_s: 20 });
  const chunks = Array.isArray(out?.chunks) ? out.chunks : [];
  if (chunks.length) {
    return chunks.map((c) => ({
      start: Math.round((c.timestamp?.[0] ?? 0) * 100) / 100,
      end: Math.round((c.timestamp?.[1] ?? (c.timestamp?.[0] ?? 0) + 0.4) * 100) / 100,
      word: String(c.text || '').trim(),
    })).filter((w) => w.word);
  }
  const words = String(out?.text || '').trim().split(/\s+/).filter(Boolean);
  return words.map((word, i) => ({ start: i * 0.4, end: (i + 1) * 0.4, word }));
}

export async function runLocalBackgroundCutout({ sourceCanvas, onProgress }) {
  onProgress?.('loading ONNX runtime…');
  const { pipeline, RawImage } = await import('@huggingface/transformers');
  const device = await pickDevice();
  onProgress?.(`loading cutout model (${device})…`);

  if (!cutoutPipe) {
    cutoutPipe = await pipeline('image-segmentation', 'Xenova/modnet', { device });
  }

  onProgress?.('generating foreground matte…');
  const image = RawImage.fromCanvas(sourceCanvas);
  const result = await cutoutPipe(image);
  const maskObj = Array.isArray(result) ? result[0]?.mask : result?.mask;
  if (!maskObj || typeof maskObj.toCanvas !== 'function') {
    throw new Error('Model returned no mask canvas.');
  }
  onProgress?.('AI matte ready');
  return maskObj.toCanvas();
}
