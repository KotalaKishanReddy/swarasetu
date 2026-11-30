import { LanguageCode } from '../types';

const WHISPER_LANG_MAP: Record<LanguageCode, string> = {
  'te-IN': 'telugu',
  'hi-IN': 'hindi',
  'ta-IN': 'tamil',
  'en-IN': 'english',
};

type TranscriberFn = (
  audio: Float32Array,
  opts?: Record<string, unknown>
) => Promise<{ text: string }>;

type PipelineFn = (
  task: string,
  model: string,
  opts?: Record<string, unknown>
) => Promise<TranscriberFn>;

let cachedTranscriber: TranscriberFn | null = null;
let loadingPromise: Promise<TranscriberFn> | null = null;

/**
 * Decodes a recorded audio Blob into 16kHz mono Float32Array for Whisper.
 */
async function decodeBlobTo16kMono(blob: Blob): Promise<Float32Array> {
  const arrayBuffer = await blob.arrayBuffer();
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext })
      .webkitAudioContext;
  const audioCtx = new AudioCtx({ sampleRate: 16000 });
  try {
    const decoded = await audioCtx.decodeAudioData(arrayBuffer);
    if (decoded.numberOfChannels === 1) {
      return decoded.getChannelData(0);
    }
    const ch0 = decoded.getChannelData(0);
    const ch1 = decoded.getChannelData(1);
    const mono = new Float32Array(decoded.length);
    for (let i = 0; i < decoded.length; i++) {
      mono[i] = (ch0[i] + ch1[i]) * 0.5;
    }
    return mono;
  } finally {
    await audioCtx.close().catch(() => {});
  }
}

/**
 * Lazily loads OpenAI Whisper-Tiny (`onnx-community/whisper-tiny`) in the browser
 * via Transformers.js (WASM, zero API keys required) and transcribes a recorded Blob.
 */
export async function transcribeWithWhisper(
  blob: Blob,
  language: LanguageCode,
  onProgress?: (status: string) => void
): Promise<string> {
  if (!cachedTranscriber) {
    if (!loadingPromise) {
      loadingPromise = (async () => {
        onProgress?.('Loading on-device Whisper-Tiny model (first time only)...');
        const cdnUrl =
          'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.1.2/dist/transformers.min.js';
        const mod = (await import(/* @vite-ignore */ cdnUrl)) as {
          pipeline: PipelineFn;
          env: { allowLocalModels: boolean };
        };
        mod.env.allowLocalModels = false;

        const transcriber = await mod.pipeline(
          'automatic-speech-recognition',
          'onnx-community/whisper-tiny',
          {
            dtype: 'q8',
            device: 'wasm',
            progress_callback: (p: { status?: string; progress?: number }) => {
              if (p.status === 'progress' && typeof p.progress === 'number') {
                onProgress?.(
                  `Downloading Whisper-Tiny on-device STT: ${Math.round(p.progress)}%`
                );
              }
            },
          }
        );
        cachedTranscriber = transcriber;
        return transcriber;
      })();
    }
    try {
      await loadingPromise;
    } catch (err) {
      loadingPromise = null;
      throw err;
    }
  }

  onProgress?.('Transcribing your recorded voice with Whisper-Tiny...');
  const audioData = await decodeBlobTo16kMono(blob);
  const result = await cachedTranscriber!(audioData, {
    language: WHISPER_LANG_MAP[language] || 'english',
    task: 'transcribe',
  });

  return (result?.text || '').trim();
}
