import React, { useState, useRef, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  Check,
  Droplets,
  HeartPulse,
  HelpCircle,
  Languages,
  Mic,
  MicOff,
  Phone,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Stethoscope,
  Volume2,
  X,
  Bath,
} from 'lucide-react';
import { LANGUAGE_LIST, LANGUAGE_PACKS } from '../data/languages';
import {
  LanguageCode,
  PersonalVocabItem,
  QuickPhrase,
  ReconstructionAlternative,
  ReconstructionResult,
} from '../types';
import { reconstructSpeech } from '../engines/reconstructionEngine';
import { transcribeWithWhisper } from '../engines/whisperEngine';
import {
  AudioMonitorHandle,
  SpeechRecognitionHandle,
  speakText,
  startAudioMonitor,
  startSpeechRecognition,
} from '../engines/speechEngine';
import { Waveform } from './Waveform';
import { EmergencyCard } from './EmergencyCard';

interface SpeakTabProps {
  language: LanguageCode;
  onChangeLanguage: (lang: LanguageCode) => void;
  personalVocab: PersonalVocabItem[];
  onSaveVocab: (spokenPattern: string, preferredText: string, englishMeaning: string, category: ReconstructionResult['category']) => void;
  onRecordUtterance: (clarityScore: number, wpm: number, summary: string) => void;
  isOffline: boolean;
}

const PHRASE_ICONS: Record<QuickPhrase['icon'], React.ReactNode> = {
  water: <Droplets className="h-6 w-6 text-sky-600" />,
  pain: <HeartPulse className="h-6 w-6 text-rose-600" />,
  help: <HelpCircle className="h-6 w-6 text-amber-600" />,
  doctor: <Stethoscope className="h-6 w-6 text-emerald-600" />,
  washroom: <Bath className="h-6 w-6 text-indigo-600" />,
  family: <Phone className="h-6 w-6 text-violet-600" />,
};

export const SpeakTab: React.FC<SpeakTabProps> = ({
  language,
  onChangeLanguage,
  personalVocab,
  onSaveVocab,
  onRecordUtterance,
  isOffline,
}) => {
  const pack = LANGUAGE_PACKS[language];

  const [isListening, setIsListening] = useState(false);
  const [handsFree, setHandsFree] = useState(false);
  const [waveformBars, setWaveformBars] = useState<number[]>([]);
  const [isNoisy, setIsNoisy] = useState(false);
  const [interimText, setInterimText] = useState('');
  const [manualInput, setManualInput] = useState('');
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const [recordedAudioUrl, setRecordedAudioUrl] = useState<string | null>(null);
  const [recentSaved, setRecentSaved] = useState<
    { id: string; text: string; english: string; time: string }[]
  >([]);

  const [result, setResult] = useState<ReconstructionResult | null>(null);
  const [showEmergency, setShowEmergency] = useState(false);
  const [preserveMixed, setPreserveMixed] = useState(false);
  const [showTranslation, setShowTranslation] = useState(true);
  const [ttsRate, setTtsRate] = useState(0.92);
  const [ttsVolume, setTtsVolume] = useState(1);
  const [vocabSavedToast, setVocabSavedToast] = useState(false);

  const monitorRef = useRef<AudioMonitorHandle | null>(null);
  const sttRef = useRef<SpeechRecognitionHandle | null>(null);
  const noisyFramesRef = useRef(0);
  const speechDetectedRef = useRef(false);
  const interimRef = useRef('');
  const inputRef = useRef<HTMLInputElement | null>(null);
  const resultRef = useRef<HTMLElement | null>(null);
  const recordedBlobRef = useRef<Blob | null>(null);

  useEffect(() => {
    return () => {
      monitorRef.current?.stop().catch(() => {});
      sttRef.current?.stop();
    };
  }, []);

  const getSpokenText = (res: ReconstructionResult) =>
    preserveMixed ? res.mixedText : res.nativeText;

  const speakWithFeedback = (text: string, lang: LanguageCode, rateOverride?: number, volOverride?: number) => {
    speakText(text, lang, {
      rate: rateOverride ?? ttsRate,
      volume: volOverride ?? ttsVolume,
      onStatus: ({ usedSystemVoice }) => {
        if (!usedSystemVoice) {
          setStatusNote(
            'Audio chime played. Note: Your browser/OS has no TTS voice pack installed for spoken voice output.'
          );
        }
      },
    });
  };

  const processTranscript = (raw: string, sttConfidence?: number) => {
    if (!raw.trim()) return;
    const reconstructed = reconstructSpeech(
      raw,
      language,
      personalVocab,
      sttConfidence
    );
    setResult(reconstructed);
    setVocabSavedToast(false);
    window.setTimeout(() => {
      resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 50);
    setRecentSaved((prev) => [
      {
        id: `rec-${Date.now()}`,
        text: getSpokenText(reconstructed),
        english: reconstructed.englishText,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
      ...prev.slice(0, 7),
    ]);

    if (reconstructed.isEmergency) {
      setShowEmergency(true);
    }

    onRecordUtterance(
      reconstructed.confidence,
      48,
      reconstructed.englishText
    );

    // High confidence & non-medical -> speak immediately
    if (!reconstructed.needsConfirmation && !reconstructed.isEmergency) {
      speakWithFeedback(getSpokenText(reconstructed), language);
    }
  };

  const transcribeRecordedBlob = async (blob: Blob) => {
    try {
      const text = await transcribeWithWhisper(blob, language, (msg) =>
        setStatusNote(msg)
      );
      if (text) {
        setStatusNote(null);
        processTranscript(text, 0.84);
      } else {
        setStatusNote(
          'Whisper-Tiny heard your recording but could not detect clear words. Try speaking closer to the mic or type below.'
        );
      }
    } catch {
      setStatusNote(
        'Could not load on-device Whisper-Tiny model (check internet for first-time download) or type what you said below.'
      );
    }
  };

  const stopListening = async (): Promise<Blob | null> => {
    sttRef.current?.stop();
    sttRef.current = null;
    setIsListening(false);
    setWaveformBars([]);

    if (monitorRef.current) {
      const blob = await monitorRef.current.stop();
      monitorRef.current = null;
      if (blob && blob.size > 0) {
        recordedBlobRef.current = blob;
        setRecordedAudioUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return URL.createObjectURL(blob);
        });
        return blob;
      }
    }
    return null;
  };

  const startListening = async () => {
    setStatusNote(null);
    setIsNoisy(false);
    setInterimText('');
    interimRef.current = '';
    noisyFramesRef.current = 0;
    speechDetectedRef.current = false;

    speakWithFeedback("I'm listening. Take your time.", 'en-IN', ttsRate, ttsVolume * 0.75);

    try {
      setIsListening(true);
      monitorRef.current = await startAudioMonitor((bars, rms) => {
        setWaveformBars(bars);
        if (rms > 0.015) {
          speechDetectedRef.current = true;
        }
        // Ambient noise floor check
        if (rms > 0.36) {
          noisyFramesRef.current += 1;
          if (noisyFramesRef.current > 24) {
            setIsNoisy(true);
          }
        } else {
          noisyFramesRef.current = Math.max(0, noisyFramesRef.current - 1);
        }
      });

      sttRef.current = startSpeechRecognition(
        language,
        (interim) => {
          interimRef.current = interim;
          setInterimText(interim);
        },
        (finalText, conf) => {
          interimRef.current = '';
          setInterimText('');
          if (isNoisy) {
            speakWithFeedback(pack.noiseWarning, 'en-IN');
            stopListening();
            return;
          }
          processTranscript(finalText, conf);
          if (!handsFree) {
            stopListening();
          }
        },
        (err) => {
          setStatusNote(err);
        }
      );
    } catch {
      setIsListening(false);
      setStatusNote(
        'Microphone access was not granted. You can still type or tap a demo/quick phrase below.'
      );
    }
  };

  const toggleMic = async () => {
    if (isListening) {
      const capturedText = interimRef.current.trim();
      const blob = await stopListening();
      if (capturedText) {
        processTranscript(capturedText, 0.78);
      } else if (blob && blob.size > 1000 && speechDetectedRef.current) {
        await transcribeRecordedBlob(blob);
      } else if (speechDetectedRef.current) {
        setStatusNote(
          'Your voice audio was recorded. Tap Reconstruct to run on-device Whisper-Tiny or type below.'
        );
      }
    } else {
      startListening();
    }
  };

  const handleConfirmYes = () => {
    if (!result) return;
    const chosen = getSpokenText(result);
    speakText(chosen, language, { rate: ttsRate, volume: ttsVolume });
    onSaveVocab(
      result.rawTranscript,
      result.nativeText,
      result.englishText,
      result.category
    );
    setResult({ ...result, needsConfirmation: false, confidence: 95 });
    setVocabSavedToast(true);
  };

  const handleSelectAlternative = (alt: ReconstructionAlternative) => {
    const textToSpeak = preserveMixed ? alt.mixedText : alt.nativeText;
    speakText(textToSpeak, language, { rate: ttsRate, volume: ttsVolume });
    if (result) {
      onSaveVocab(
        result.rawTranscript,
        alt.nativeText,
        alt.englishText,
        alt.category
      );
      setResult({
        ...result,
        nativeText: alt.nativeText,
        mixedText: alt.mixedText,
        englishText: alt.englishText,
        confidence: 92,
        needsConfirmation: false,
        category: alt.category,
      });
      setVocabSavedToast(true);
    }
  };

  const handleQuickPhrase = (phrase: QuickPhrase) => {
    const spoken = preserveMixed ? phrase.mixedText : phrase.nativeText;
    speakText(spoken, language, { rate: ttsRate, volume: ttsVolume });
    setResult({
      rawTranscript: phrase.label,
      nativeText: phrase.nativeText,
      mixedText: phrase.mixedText,
      englishText: phrase.englishText,
      confidence: 100,
      category: phrase.category,
      needsConfirmation: false,
      isEmergency: phrase.category === 'emergency',
      languageUncertain: false,
      alternatives: [],
      detectedTokens: [phrase.label],
      engineLabel: isOffline ? 'Offline Quick-Phrase Card' : 'Quick-Phrase Card',
    });
    if (phrase.category === 'emergency') {
      setShowEmergency(true);
    }
  };

  const runSimulation = (sample: string, conf?: number, simulateNoise = false) => {
    setStatusNote(null);
    if (simulateNoise) {
      setIsNoisy(true);
      speakText(pack.noiseWarning, 'en-IN', { rate: ttsRate, volume: ttsVolume });
      return;
    }
    setIsNoisy(false);
    processTranscript(sample, conf);
  };

  return (
    <div className="space-y-6">
      <AnimatePresence>
        {showEmergency && (
          <EmergencyCard
            onSpeakEmergency={() =>
              speakText(
                'Emergency! I need medical help. Please call 112.',
                'en-IN',
                { rate: 0.95, volume: 1 }
              )
            }
            onDismiss={() => setShowEmergency(false)}
          />
        )}
      </AnimatePresence>

      {/* Background Noise Banner */}
      {isNoisy && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-amber-500 bg-amber-50 p-4 text-amber-950"
        >
          <div className="flex items-center gap-3">
            <AlertCircle className="h-6 w-6 shrink-0 text-amber-600" />
            <p className="text-sm font-bold md:text-base">{pack.noiseWarning}</p>
          </div>
          <button
            onClick={() => setIsNoisy(false)}
            className="rounded-xl bg-amber-200 px-3 py-1.5 text-xs font-bold text-amber-950 hover:bg-amber-300"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Main Voice Capture Card */}
      <section className="high-contrast-card rounded-3xl p-5 md:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-extrabold text-slate-900">
              Speak Naturally — {pack.nativeName}
            </h2>
            <p className="text-sm font-medium text-slate-600">
              {isListening
                ? pack.listeningPrompt
                : 'Tap the large microphone button. Long pauses are always okay.'}
            </p>
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 rounded-2xl border-2 border-slate-200 bg-slate-50 px-4 py-2.5">
            <input
              type="checkbox"
              checked={handsFree}
              onChange={(e) => setHandsFree(e.target.checked)}
              className="h-5 w-5 rounded border-slate-400 text-brand-600"
            />
            <span className="text-sm font-bold text-slate-800">
              Hands-Free Mode
            </span>
          </label>
        </div>

        {/* Big High-Contrast Mic Button + Waveform */}
        <div className="mt-6 flex flex-col items-center gap-5">
          <motion.button
            whileTap={{ scale: 0.95 }}
            onClick={toggleMic}
            aria-label={isListening ? 'Stop listening' : 'Start speaking'}
            className={`relative flex h-28 w-28 items-center justify-center rounded-full border-4 shadow-xl transition md:h-32 md:w-32 ${
              isListening
                ? 'border-rose-300 bg-rose-600 text-white hover:bg-rose-700'
                : 'border-brand-200 bg-brand-500 text-white hover:bg-brand-600'
            }`}
          >
            {isListening ? (
              <MicOff className="h-12 w-12" />
            ) : (
              <Mic className="h-12 w-12" />
            )}
          </motion.button>

          <Waveform
            bars={waveformBars}
            isListening={isListening}
            isNoisy={isNoisy}
          />

          {interimText && (
            <div
              aria-live="polite"
              className="w-full rounded-2xl bg-slate-100 px-4 py-3 text-center text-base font-semibold text-slate-700"
            >
              Hearing: “{interimText}”
            </div>
          )}

          {statusNote && (
            <p
              aria-live="polite"
              className="rounded-xl bg-amber-50 px-3 py-2 text-center text-xs font-semibold text-amber-900"
            >
              {statusNote}
            </p>
          )}

          {recordedAudioUrl && (
            <div className="flex w-full flex-wrap items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5">
              <span className="text-xs font-bold text-slate-700">
                Your Recorded Voice:
              </span>
              <audio controls src={recordedAudioUrl} className="h-9 max-w-xs" />
            </div>
          )}
        </div>

        {/* Minimal Typing / Demo Simulation Bar */}
        <div className="mt-6 border-t border-slate-200 pt-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const textToProcess = manualInput.trim() || interimText.trim();
              if (textToProcess) {
                setStatusNote(null);
                processTranscript(textToProcess);
                setManualInput('');
              } else if (recordedBlobRef.current) {
                transcribeRecordedBlob(recordedBlobRef.current);
              } else {
                setStatusNote('Please type a phrase or speak into the mic first, then tap Reconstruct.');
                inputRef.current?.focus();
              }
            }}
            className="flex flex-col gap-2 sm:flex-row"
          >
            <input
              ref={inputRef}
              type="text"
              aria-label="Type or paste fragmented speech"
              value={manualInput}
              onChange={(e) => setManualInput(e.target.value)}
              placeholder='Type or paste fragmented speech (e.g. "Na...ku...nee...llu...ka...vali.")'
              className="min-h-[48px] flex-1 rounded-2xl border-2 border-slate-200 px-4 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:border-brand-500"
            />
            <button
              type="submit"
              className="min-h-[48px] rounded-2xl bg-slate-900 px-5 text-sm font-bold text-white hover:bg-slate-800"
            >
              Reconstruct
            </button>
          </form>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-slate-500">
              <Sparkles className="h-3.5 w-3.5 text-brand-500" />
              Test Demo Inputs:
            </span>
            <button
              type="button"
              onClick={() => runSimulation('Na...ku...nee...llu...ka...vali.', 0.88)}
              className="rounded-xl bg-brand-50 px-3 py-1.5 text-xs font-bold text-brand-700 hover:bg-brand-100"
            >
              Fragmented Telugu
            </button>
            <button
              type="button"
              onClick={() => runSimulation('Naaku water kavali.', 0.91)}
              className="rounded-xl bg-brand-50 px-3 py-1.5 text-xs font-bold text-brand-700 hover:bg-brand-100"
            >
              Mixed Telugu-English
            </button>
            <button
              type="button"
              onClick={() => runSimulation('Mujhe pain ho raha hai', 0.85)}
              className="rounded-xl bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-800 hover:bg-amber-100"
            >
              Medical (Confirm)
            </button>
            <button
              type="button"
              onClick={() => runSimulation('uhh...', 0.45)}
              className="rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-200"
            >
              Low Confidence
            </button>
            <button
              type="button"
              onClick={() => runSimulation('', 0.5, true)}
              className="rounded-xl bg-amber-100 px-3 py-1.5 text-xs font-bold text-amber-900 hover:bg-amber-200"
            >
              High Noise
            </button>
            <button
              type="button"
              onClick={() => runSimulation('Chest pain... help 112', 0.82)}
              className="rounded-xl bg-red-100 px-3 py-1.5 text-xs font-bold text-red-800 hover:bg-red-200"
            >
              Emergency 112
            </button>
          </div>
        </div>
      </section>

      {/* Reconstructed Output & Confirmation Card */}
      {result && (
        <motion.section
          ref={resultRef}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="high-contrast-card rounded-3xl p-5 md:p-7"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`rounded-full px-3 py-1 text-xs font-extrabold tabular-nums ${
                  result.confidence >= 75
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-amber-100 text-amber-900'
                }`}
              >
                Confidence: {result.confidence}%
              </span>
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">
                {result.engineLabel}
              </span>
            </div>

            {/* Mixed-language vs Full translation toggle */}
            <button
              onClick={() => setPreserveMixed((m) => !m)}
              className="flex items-center gap-1.5 rounded-xl border-2 border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
            >
              <Languages className="h-4 w-4 text-brand-500" />
              {preserveMixed ? 'Mixed-Language Output' : 'Full Regional Output'}
            </button>
          </div>

          <p className="mt-3 text-xs font-semibold text-slate-500">
            Heard: “{result.rawTranscript}”
          </p>

          <p className="mt-2 text-2xl font-extrabold leading-snug text-slate-900 md:text-4xl">
            {getSpokenText(result)}
          </p>

          {showTranslation && language !== 'en-IN' && (
            <p className="mt-2 text-base font-bold text-brand-700">
              English: {result.englishText}
            </p>
          )}

          {/* Language Uncertain Helper */}
          {result.languageUncertain && (
            <div className="mt-4 rounded-2xl border-2 border-brand-200 bg-brand-50 p-3">
              <p className="text-xs font-bold text-brand-900">
                Language uncertain — tap your preferred language:
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {LANGUAGE_LIST.map((l) => (
                  <button
                    key={l.code}
                    onClick={() => onChangeLanguage(l.code)}
                    className={`rounded-xl px-3 py-1.5 text-xs font-bold ${
                      l.code === language
                        ? 'bg-brand-500 text-white'
                        : 'bg-white text-slate-700'
                    }`}
                  >
                    {l.nativeName}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Low Confidence or Medical Confirmation Flow */}
          {result.needsConfirmation ? (
            <div className="mt-5 rounded-2xl border-2 border-amber-400 bg-amber-50 p-4">
              <p className="text-base font-extrabold text-amber-950">
                Is this what you wanted to say?
                {result.category === 'medical' &&
                  ' (Medical message — please confirm before speaking)'}
              </p>

              <div className="mt-3 flex flex-wrap gap-3">
                <button
                  onClick={handleConfirmYes}
                  className="flex min-h-[52px] flex-1 items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-5 text-base font-bold text-white hover:bg-emerald-700"
                >
                  <Check className="h-5 w-5" />
                  Yes, Speak & Save
                </button>
                <button
                  onClick={() =>
                    setResult((prev) =>
                      prev ? { ...prev, confidence: 55 } : null
                    )
                  }
                  className="flex min-h-[52px] items-center justify-center gap-2 rounded-2xl border-2 border-slate-300 bg-white px-5 text-base font-bold text-slate-800 hover:bg-slate-100"
                >
                  <X className="h-5 w-5" />
                  No
                </button>
                <button
                  onClick={() => {
                    setResult(null);
                    startListening();
                  }}
                  className="flex min-h-[52px] items-center justify-center gap-2 rounded-2xl border-2 border-brand-500 bg-white px-5 text-base font-bold text-brand-700 hover:bg-brand-50"
                >
                  <RotateCcw className="h-5 w-5" />
                  Try again
                </button>
              </div>

              {result.alternatives.length > 0 && (
                <div className="mt-4">
                  <p className="text-xs font-bold uppercase tracking-wider text-amber-900">
                    Or tap an alternative to speak:
                  </p>
                  <div className="mt-2 grid gap-2 sm:grid-cols-3">
                    {result.alternatives.slice(0, 3).map((alt, i) => (
                      <button
                        key={i}
                        onClick={() => handleSelectAlternative(alt)}
                        className="rounded-2xl border-2 border-amber-300 bg-white p-3 text-left transition hover:border-brand-500 hover:bg-brand-50"
                      >
                        <div className="text-sm font-extrabold text-slate-900">
                          {preserveMixed ? alt.mixedText : alt.nativeText}
                        </div>
                        <div className="mt-0.5 text-xs font-semibold text-slate-500">
                          {alt.englishText}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* TTS Playback Controls */
            <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-slate-200 pt-4">
              <button
                onClick={() =>
                  speakText(getSpokenText(result), language, {
                    rate: ttsRate,
                    volume: ttsVolume,
                  })
                }
                className="flex min-h-[48px] items-center gap-2 rounded-2xl bg-brand-500 px-5 text-sm font-bold text-white hover:bg-brand-600"
              >
                <Volume2 className="h-5 w-5" />
                Replay
              </button>

              <button
                onClick={() => setShowTranslation((s) => !s)}
                className="flex min-h-[48px] items-center gap-2 rounded-2xl border-2 border-slate-200 px-4 text-sm font-bold text-slate-700 hover:bg-slate-100"
              >
                <RefreshCw className="h-4 w-4" />
                {showTranslation ? 'Hide Translation' : 'Translate'}
              </button>

              <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2">
                <span className="text-xs font-bold text-slate-600">Speed</span>
                <input
                  type="range"
                  min={0.6}
                  max={1.3}
                  step={0.1}
                  value={ttsRate}
                  onChange={(e) => setTtsRate(Number(e.target.value))}
                  aria-label="Speech speed"
                  className="w-20 accent-brand-500"
                />
                <span className="text-xs font-extrabold text-slate-800">
                  {ttsRate.toFixed(1)}x
                </span>
              </div>

              <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2">
                <span className="text-xs font-bold text-slate-600">Vol</span>
                <input
                  type="range"
                  min={0.2}
                  max={1}
                  step={0.1}
                  value={ttsVolume}
                  onChange={(e) => setTtsVolume(Number(e.target.value))}
                  aria-label="Speech volume"
                  className="w-16 accent-brand-500"
                />
              </div>
            </div>
          )}

          {vocabSavedToast && (
            <p className="mt-3 text-xs font-bold text-emerald-700">
              ✓ Saved to your Personal Vocabulary list for faster recognition next time.
            </p>
          )}
        </motion.section>
      )}

      {/* Quick-Phrase Cards (Always available, even Offline) */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-base font-extrabold text-slate-900">
            Quick-Phrase Cards (Tap to Speak Immediately)
          </h3>
          {isOffline && (
            <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">
              Offline Ready
            </span>
          )}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {pack.quickPhrases.map((phrase) => (
            <button
              key={phrase.id}
              onClick={() => handleQuickPhrase(phrase)}
              className="high-contrast-card flex min-h-[88px] flex-col items-start justify-between rounded-2xl p-4 text-left transition hover:border-brand-500 hover:bg-brand-50/40"
            >
              <div className="flex w-full items-center justify-between">
                {PHRASE_ICONS[phrase.icon]}
                <Volume2 className="h-4 w-4 text-slate-400" />
              </div>
              <div className="mt-2">
                <div className="text-base font-extrabold text-slate-900">
                  {phrase.label}
                </div>
                <div className="text-xs font-semibold text-slate-600">
                  {preserveMixed ? phrase.mixedText : phrase.nativeText}
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Recent Spoken & Saved Phrases */}
      {recentSaved.length > 0 && (
        <section className="high-contrast-card rounded-3xl p-5">
          <h3 className="text-base font-extrabold text-slate-900">
            Recent Spoken & Saved Phrases
          </h3>
          <div className="mt-3 divide-y divide-slate-200">
            {recentSaved.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-2 py-2.5"
              >
                <div>
                  <div className="text-sm font-extrabold text-slate-900">
                    {item.text}
                  </div>
                  <div className="text-xs font-medium text-slate-500">
                    {item.english} • {item.time}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => speakWithFeedback(item.text, language)}
                    className="flex items-center gap-1 rounded-xl bg-brand-50 px-3 py-1.5 text-xs font-bold text-brand-700 hover:bg-brand-100"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    Speak
                  </button>
                  <button
                    onClick={() => {
                      onSaveVocab(item.text, item.text, item.english, 'general');
                      setVocabSavedToast(true);
                    }}
                    className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
                  >
                    Save to Vocab
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
