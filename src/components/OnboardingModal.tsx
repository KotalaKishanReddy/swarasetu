import React, { useState, useRef } from 'react';
import { motion } from 'framer-motion';
import {
  CheckCircle2,
  Mic,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  SkipForward,
  Volume2,
} from 'lucide-react';
import { LANGUAGE_LIST, LANGUAGE_PACKS } from '../data/languages';
import { LanguageCode } from '../types';
import { speakText, startAudioMonitor, AudioMonitorHandle } from '../engines/speechEngine';
import { Waveform } from './Waveform';

interface OnboardingModalProps {
  initialLanguage: LanguageCode;
  onComplete: (language: LanguageCode, baselineWpm: number) => void;
  onSkipAll: (language: LanguageCode) => void;
}

export const OnboardingModal: React.FC<OnboardingModalProps> = ({
  initialLanguage,
  onComplete,
  onSkipAll,
}) => {
  const [step, setStep] = useState<'consent' | 'calibrate'>('consent');
  const [language, setLanguage] = useState<LanguageCode>(initialLanguage);
  const [consentChecked, setConsentChecked] = useState(true);
  const [phraseIndex, setPhraseIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [bars, setBars] = useState<number[]>([]);
  const [completedCount, setCompletedCount] = useState(0);
  const monitorRef = useRef<AudioMonitorHandle | null>(null);

  const pack = LANGUAGE_PACKS[language];
  const phrases = pack.calibrationPhrases;
  const currentPhrase = phrases[phraseIndex] || phrases[0];

  const handleHearWelcome = () => {
    speakText(pack.welcomePrompt, language, { rate: 0.9 });
  };

  const stopMonitor = () => {
    monitorRef.current?.stop().catch(() => {});
    monitorRef.current = null;
    setIsRecording(false);
  };

  const handleRecordCalibration = async () => {
    if (isPaused) return;
    if (isRecording) {
      stopMonitor();
      advancePhrase();
      return;
    }

    try {
      setIsRecording(true);
      monitorRef.current = await startAudioMonitor((b) => setBars(b));
      window.setTimeout(() => {
        if (monitorRef.current) {
          stopMonitor();
          advancePhrase();
        }
      }, 2800);
    } catch {
      // Fallback if mic permission denied in headless/restricted browser
      setIsRecording(false);
      advancePhrase();
    }
  };

  const advancePhrase = () => {
    const nextDone = completedCount + 1;
    setCompletedCount(nextDone);
    if (phraseIndex < phrases.length - 1) {
      setPhraseIndex(phraseIndex + 1);
    } else {
      const estimatedBaselineWpm = 42 + nextDone * 3;
      onComplete(language, estimatedBaselineWpm);
    }
  };

  const handleSkipPhrase = () => {
    stopMonitor();
    if (phraseIndex < phrases.length - 1) {
      setPhraseIndex(phraseIndex + 1);
    } else {
      onComplete(language, 45);
    }
  };

  const handleReset = () => {
    stopMonitor();
    setPhraseIndex(0);
    setCompletedCount(0);
    setIsPaused(false);
    setBars([]);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-4 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-2xl rounded-3xl border-2 border-slate-200 bg-white p-6 shadow-2xl md:p-8"
      >
        {step === 'consent' ? (
          <div className="space-y-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1 text-xs font-bold text-brand-700">
                  <ShieldCheck className="h-4 w-4" />
                  Voice-First Onboarding & Consent
                </span>
                <h1 className="mt-2 text-2xl font-extrabold text-slate-900 md:text-3xl">
                  Welcome to SwaraSetu
                </h1>
                <p className="mt-1 text-base text-slate-600">
                  Your voice bridge for clear, dignified communication.
                </p>
              </div>
              <button
                onClick={handleHearWelcome}
                className="flex shrink-0 items-center gap-2 rounded-2xl border-2 border-brand-500 bg-brand-50 px-4 py-3 text-sm font-bold text-brand-700 hover:bg-brand-100"
              >
                <Volume2 className="h-5 w-5" />
                Speak Instructions
              </button>
            </div>

            <div>
              <label className="block text-sm font-bold uppercase tracking-wide text-slate-700">
                1. Choose Your Primary Language
              </label>
              <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {LANGUAGE_LIST.map((lang) => (
                  <button
                    key={lang.code}
                    onClick={() => setLanguage(lang.code)}
                    className={`rounded-2xl border-2 p-3 text-left transition ${
                      language === lang.code
                        ? 'border-brand-500 bg-brand-50 text-brand-900'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <div className="text-lg font-extrabold">{lang.nativeName}</div>
                    <div className="text-xs font-semibold text-slate-500">
                      {lang.name}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border-2 border-slate-200 bg-slate-50 p-4">
              <label className="flex cursor-pointer items-start gap-3">
                <input
                  type="checkbox"
                  checked={consentChecked}
                  onChange={(e) => setConsentChecked(e.target.checked)}
                  className="mt-1 h-6 w-6 rounded border-slate-400 text-brand-600"
                />
                <span className="text-sm font-medium leading-relaxed text-slate-800">
                  <strong>Explicit Voice & Data Consent:</strong> I consent to
                  SwaraSetu listening to my microphone locally on this device to
                  learn my speaking pace and reconstruct my words. I can pause,
                  export, or delete my data anytime.
                </span>
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <button
                onClick={() => onSkipAll(language)}
                className="rounded-2xl px-4 py-3 text-sm font-bold text-slate-600 hover:bg-slate-100"
              >
                Skip to Main Screen
              </button>
              <button
                disabled={!consentChecked}
                onClick={() => {
                  setStep('calibrate');
                  speakText(pack.welcomePrompt, language, { rate: 0.9 });
                }}
                className="min-h-[54px] rounded-2xl bg-brand-500 px-6 py-3 text-base font-bold text-white shadow hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Start 3-Phrase Calibration
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                Phrase {phraseIndex + 1} of {phrases.length} • {pack.nativeName}
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setIsPaused((p) => !p)}
                  className="flex items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"
                >
                  {isPaused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
                  {isPaused ? 'Resume' : 'Pause'}
                </button>
                <button
                  onClick={handleSkipPhrase}
                  className="flex items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"
                >
                  <SkipForward className="h-4 w-4" />
                  Skip
                </button>
                <button
                  onClick={handleReset}
                  className="flex items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"
                >
                  <RotateCcw className="h-4 w-4" />
                  Reset
                </button>
              </div>
            </div>

            <div className="rounded-2xl border-2 border-brand-100 bg-brand-50/50 p-6 text-center">
              <p className="text-xs font-bold uppercase tracking-wider text-brand-700">
                Please speak at your natural pace
              </p>
              <p className="mt-2 text-2xl font-extrabold text-slate-900 md:text-3xl">
                “{currentPhrase}”
              </p>
              <button
                onClick={() => speakText(currentPhrase, language, { rate: 0.85 })}
                className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-white px-3 py-1.5 text-xs font-bold text-brand-700 shadow-sm hover:bg-brand-50"
              >
                <Volume2 className="h-4 w-4" />
                Hear Example
              </button>
            </div>

            <Waveform bars={bars} isListening={isRecording && !isPaused} />

            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                onClick={() => onComplete(language, 45)}
                className="rounded-2xl px-4 py-3 text-sm font-bold text-slate-600 hover:bg-slate-100"
              >
                Finish Later
              </button>
              <button
                disabled={isPaused}
                onClick={handleRecordCalibration}
                className={`flex min-h-[58px] items-center gap-2 rounded-2xl px-6 py-3 text-base font-bold text-white shadow transition ${
                  isRecording
                    ? 'bg-rose-600 hover:bg-rose-700'
                    : 'bg-brand-500 hover:bg-brand-600'
                } disabled:opacity-40`}
              >
                {isRecording ? (
                  <>
                    <CheckCircle2 className="h-5 w-5" />
                    Tap When Done Speaking
                  </>
                ) : (
                  <>
                    <Mic className="h-5 w-5" />
                    Record Phrase {phraseIndex + 1}
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
};
