import { LanguageCode } from '../types';

export interface AudioMonitorHandle {
  stop: () => Promise<Blob | null>;
}

/**
 * Starts real browser microphone capture with Web Audio AnalyserNode
 * for live waveform bars and ambient noise-floor estimation, plus MediaRecorder.
 */
export async function startAudioMonitor(
  onWaveform: (bars: number[], rmsLevel: number) => void
): Promise<AudioMonitorHandle> {
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: {
      echoCancellation: true,
      noiseSuppression: false,
      autoGainControl: true,
    },
  });

  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext })
      .webkitAudioContext;
  const audioCtx = new AudioCtx();
  if (audioCtx.state === 'suspended') {
    await audioCtx.resume().catch(() => {});
  }

  const source = audioCtx.createMediaStreamSource(stream);
  const analyser = audioCtx.createAnalyser();
  analyser.fftSize = 64;
  source.connect(analyser);

  const dataArray = new Uint8Array(analyser.frequencyBinCount);
  const timeArray = new Uint8Array(analyser.fftSize);
  let rafId = 0;
  let stopped = false;

  const chunks: BlobPart[] = [];
  let mediaRecorder: MediaRecorder | null = null;
  if (typeof MediaRecorder !== 'undefined') {
    try {
      mediaRecorder = new MediaRecorder(stream);
      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };
      mediaRecorder.start(200);
    } catch {
      mediaRecorder = null;
    }
  }

  const tick = () => {
    if (stopped) return;
    analyser.getByteFrequencyData(dataArray);
    analyser.getByteTimeDomainData(timeArray);

    let sumSq = 0;
    for (let i = 0; i < timeArray.length; i++) {
      const normalized = (timeArray[i] - 128) / 128;
      sumSq += normalized * normalized;
    }
    const rms = Math.sqrt(sumSq / timeArray.length);

    const bars = Array.from({ length: 20 }, (_, idx) => {
      const val = dataArray[idx % dataArray.length] || 0;
      return Math.max(8, Math.round((val / 255) * 100));
    });

    onWaveform(bars, rms);
    rafId = requestAnimationFrame(tick);
  };

  rafId = requestAnimationFrame(tick);

  return {
    stop: () =>
      new Promise<Blob | null>((resolve) => {
        stopped = true;
        cancelAnimationFrame(rafId);

        const cleanupStream = () => {
          stream.getTracks().forEach((t) => t.stop());
          if (audioCtx.state !== 'closed') {
            audioCtx.close().catch(() => {});
          }
        };

        if (mediaRecorder && mediaRecorder.state !== 'inactive') {
          mediaRecorder.onstop = () => {
            const blob =
              chunks.length > 0
                ? new Blob(chunks, { type: mediaRecorder?.mimeType || 'audio/webm' })
                : null;
            cleanupStream();
            resolve(blob);
          };
          try {
            mediaRecorder.stop();
          } catch {
            cleanupStream();
            resolve(null);
          }
        } else {
          cleanupStream();
          resolve(null);
        }
      }),
  };
}

export interface SpeechRecognitionHandle {
  stop: () => void;
}

interface BrowserSpeechRecognition extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((ev: { error: string }) => void) | null;
  onend: (() => void) | null;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      0: { transcript: string; confidence: number };
    };
  };
}

export function isSpeechRecognitionSupported(): boolean {
  const win = window as unknown as Record<string, unknown>;
  return Boolean(win.SpeechRecognition || win.webkitSpeechRecognition);
}

/**
 * Starts browser SpeechRecognition with long-pause tolerance (3.5s silence window)
 * so dysarthric / apraxic speakers are never cut off mid-sentence.
 */
export function startSpeechRecognition(
  language: LanguageCode,
  onInterim: (transcript: string) => void,
  onFinal: (transcript: string, confidence: number) => void,
  onError: (message: string, fatal: boolean) => void
): SpeechRecognitionHandle {
  const win = window as unknown as {
    SpeechRecognition?: new () => BrowserSpeechRecognition;
    webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
  };
  const RecognitionCtor = win.SpeechRecognition || win.webkitSpeechRecognition;

  if (!RecognitionCtor) {
    onError(
      'Browser SpeechRecognition is not available in this browser. Your microphone audio is still being recorded.',
      true
    );
    return { stop: () => {} };
  }

  const recognition = new RecognitionCtor();
  recognition.lang = language;
  recognition.continuous = true;
  recognition.interimResults = true;
  recognition.maxAlternatives = 3;

  let accumulated = '';
  let lastConfidence = 0.8;
  let silenceTimer: number | null = null;
  let manuallyStopped = false;

  const flushFinal = () => {
    if (silenceTimer) {
      window.clearTimeout(silenceTimer);
      silenceTimer = null;
    }
    if (accumulated.trim()) {
      const text = accumulated.trim();
      accumulated = '';
      onFinal(text, lastConfidence);
    }
  };

  recognition.onresult = (event) => {
    let interim = '';
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const res = event.results[i];
      const text = res[0]?.transcript || '';
      if (res.isFinal) {
        accumulated += ` ${text}`;
        if (res[0]?.confidence) {
          lastConfidence = res[0].confidence;
        }
      } else {
        interim += ` ${text}`;
      }
    }

    onInterim(`${accumulated} ${interim}`.trim());

    // Long-pause tolerance: wait 3.5 seconds of silence before finalizing
    if (silenceTimer) window.clearTimeout(silenceTimer);
    silenceTimer = window.setTimeout(() => {
      flushFinal();
    }, 3500);
  };

  recognition.onerror = (event) => {
    if (event.error === 'no-speech' && !manuallyStopped) {
      return; // allow long pauses without failing
    }
    const isFatal =
      event.error === 'network' ||
      event.error === 'service-not-allowed' ||
      event.error === 'not-allowed';
    const msg =
      event.error === 'network'
        ? 'Browser speech-to-text service unreachable (common on Linux/offline). Audio was still recorded via your microphone.'
        : `Speech recognition: ${event.error}`;
    onError(msg, isFatal);
  };

  recognition.onend = () => {
    if (!manuallyStopped) {
      flushFinal();
    }
  };

  try {
    recognition.start();
  } catch {
    onError('Could not start speech recognition.', true);
  }

  return {
    stop: () => {
      manuallyStopped = true;
      flushFinal();
      try {
        recognition.stop();
      } catch {
        // ignore if already stopped
      }
    },
  };
}

/**
 * Plays a gentle Web Audio API chime so the user always gets audible feedback
 * even on systems where OS TTS voices are missing.
 */
export function playFeedbackTone(freq = 520, durationSec = 0.16, volume = 0.25): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + durationSec);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + durationSec);
    osc.onended = () => {
      ctx.close().catch(() => {});
    };
  } catch {
    // ignore if audio context blocked
  }
}

export interface SpeakResult {
  usedSystemVoice: boolean;
  voiceName?: string;
}

let activeAudioEl: HTMLAudioElement | null = null;

function speakWithBrowserSynth(
  text: string,
  language: LanguageCode,
  rate: number,
  vol: number,
  onStatus?: (status: SpeakResult) => void
): void {
  if (!('speechSynthesis' in window)) {
    playFeedbackTone(540, 0.14, Math.min(0.25, vol * 0.25));
    onStatus?.({ usedSystemVoice: false });
    return;
  }

  const synth = window.speechSynthesis;
  const doSpeak = () => {
    try {
      synth.cancel();
      if (synth.paused) synth.resume();

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = language;
      utterance.rate = rate;
      utterance.volume = vol;

      const voices = synth.getVoices();
      const exactVoice = voices.find((v) =>
        v.lang.toLowerCase().startsWith(language.toLowerCase())
      );
      const langPrefixVoice = voices.find((v) =>
        v.lang.toLowerCase().startsWith(language.split('-')[0].toLowerCase())
      );
      const englishVoice = voices.find((v) =>
        v.lang.toLowerCase().startsWith('en')
      );

      const chosen = exactVoice || langPrefixVoice || englishVoice || voices[0];
      if (chosen) {
        utterance.voice = chosen;
        utterance.lang = chosen.lang;
      }

      if (voices.length === 0) {
        playFeedbackTone(540, 0.14, Math.min(0.25, vol * 0.25));
      }

      utterance.onerror = () => {
        onStatus?.({ usedSystemVoice: false });
      };

      synth.speak(utterance);
      onStatus?.({
        usedSystemVoice: voices.length > 0,
        voiceName: chosen?.name,
      });
    } catch {
      onStatus?.({ usedSystemVoice: false });
    }
  };

  const voices = synth.getVoices();
  if (voices.length === 0) {
    let fired = false;
    const handler = () => {
      if (fired) return;
      fired = true;
      synth.removeEventListener('voiceschanged', handler);
      doSpeak();
    };
    synth.addEventListener('voiceschanged', handler);
    window.setTimeout(handler, 250);
  } else {
    doSpeak();
  }
}

/**
 * Speaks text aloud reliably across Linux, macOS, Windows, and mobile:
 * 1) Plays real synthesized WAV audio from `/api/tts` (espeak-ng, 100% offline/no keys).
 * 2) Falls back to browser `speechSynthesis` if `/api/tts` is unavailable.
 */
export function speakText(
  text: string,
  language: LanguageCode,
  options: { rate?: number; volume?: number; onStatus?: (status: SpeakResult) => void } = {}
): void {
  if (typeof window === 'undefined' || !text.trim()) return;

  const rate = options.rate ?? 0.92;
  const vol = Math.max(0, Math.min(1, options.volume ?? 1));

  if (activeAudioEl) {
    activeAudioEl.pause();
    activeAudioEl = null;
  }
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }

  const ttsUrl = `/api/tts?text=${encodeURIComponent(text)}&lang=${encodeURIComponent(
    language
  )}&rate=${encodeURIComponent(String(rate))}`;

  fetch(ttsUrl)
    .then((resp) => {
      if (!resp.ok) throw new Error('TTS HTTP error');
      const ct = resp.headers.get('content-type') || '';
      if (!ct.includes('audio')) throw new Error('Non-audio response');
      return resp.blob();
    })
    .then((blob) => {
      const objUrl = URL.createObjectURL(blob);
      const audio = new Audio(objUrl);
      audio.volume = vol;
      activeAudioEl = audio;
      audio.onended = () => {
        URL.revokeObjectURL(objUrl);
        if (activeAudioEl === audio) activeAudioEl = null;
      };
      audio.onerror = () => {
        URL.revokeObjectURL(objUrl);
        speakWithBrowserSynth(text, language, rate, vol, options.onStatus);
      };
      audio
        .play()
        .then(() => {
          options.onStatus?.({
            usedSystemVoice: true,
            voiceName: `SwaraSetu Local Voice (${language})`,
          });
        })
        .catch(() => {
          URL.revokeObjectURL(objUrl);
          speakWithBrowserSynth(text, language, rate, vol, options.onStatus);
        });
    })
    .catch(() => {
      speakWithBrowserSynth(text, language, rate, vol, options.onStatus);
    });
}
