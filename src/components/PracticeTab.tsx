import React, { useState, useRef } from 'react';
import { AlertCircle, CheckCircle2, Mic, MicOff, Volume2 } from 'lucide-react';
import { LANGUAGE_PACKS } from '../data/languages';
import { LanguageCode } from '../types';
import {
  AudioMonitorHandle,
  speakText,
  startAudioMonitor,
} from '../engines/speechEngine';
import { Waveform } from './Waveform';

interface PracticeTabProps {
  language: LanguageCode;
  baselineWpm: number;
  onLogPractice: (clarity: number, wpm: number, note: string) => void;
}

interface AcousticStats {
  totalFrames: number;
  voicedFrames: number;
  noisyFrames: number;
  peakRms: number;
  voicedRmsValues: number[];
  burstCount: number;
  wasInVoice: boolean;
}

function createEmptyStats(): AcousticStats {
  return {
    totalFrames: 0,
    voicedFrames: 0,
    noisyFrames: 0,
    peakRms: 0,
    voicedRmsValues: [],
    burstCount: 0,
    wasInVoice: false,
  };
}

function computeAcousticScore(
  stats: AcousticStats,
  elapsedSec: number,
  targetDurationSec: number
): { clarity: number; wpm: number; message: string; hasSpeech: boolean } {
  if (stats.voicedFrames < 5 || stats.peakRms < 0.015) {
    return {
      clarity: Math.min(14, stats.voicedFrames * 2),
      wpm: 0,
      hasSpeech: false,
      message:
        'No clear voice energy detected. Hold the mic closer and speak steadily.',
    };
  }

  // 1. Duration & breath support match (up to 40 pts)
  const voicedRatio = stats.voicedFrames / Math.max(1, stats.totalFrames);
  const voicedSec = elapsedSec * voicedRatio;
  const durationRatio = Math.min(1, voicedSec / Math.max(1, targetDurationSec));
  const durationScore = durationRatio * 40;

  // 2. Amplitude steadiness across voiced frames (up to 35 pts)
  const meanRms =
    stats.voicedRmsValues.reduce((a, b) => a + b, 0) /
    stats.voicedRmsValues.length;
  const variance =
    stats.voicedRmsValues.reduce((acc, v) => acc + (v - meanRms) ** 2, 0) /
    stats.voicedRmsValues.length;
  const cv = meanRms > 0 ? Math.sqrt(variance) / meanRms : 1; // coefficient of variation
  const steadinessScore = Math.max(0, Math.min(35, (1 - Math.min(1, cv)) * 35));

  // 3. Clean signal vs clipping/background noise (up to 25 pts)
  const noiseRatio = stats.noisyFrames / Math.max(1, stats.totalFrames);
  const claritySignalScore = Math.max(0, 25 - noiseRatio * 40);

  const clarity = Math.max(
    18,
    Math.min(96, Math.round(durationScore + steadinessScore + claritySignalScore))
  );

  // Estimate speaking rate from detected voice bursts / syllables
  const wpm = Math.max(
    18,
    Math.min(130, Math.round((Math.max(1, stats.burstCount) / Math.max(1, elapsedSec)) * 45))
  );

  let message = 'Good effort! Keep practicing steady breath support.';
  if (clarity >= 78) {
    message = 'Strong, steady vocal control! Logged to your Progress.';
  } else if (clarity < 50) {
    message =
      'Voice was brief or uneven. Try speaking a bit louder and holding the sound steadily.';
  } else if (noiseRatio > 0.25) {
    message =
      'Background noise affected clarity. Try moving to a quieter spot.';
  }

  return { clarity, wpm, message, hasSpeech: true };
}

export const PracticeTab: React.FC<PracticeTabProps> = ({
  language,
  baselineWpm,
  onLogPractice,
}) => {
  const pack = LANGUAGE_PACKS[language];
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [isRecording, setIsRecording] = useState(false);
  const [bars, setBars] = useState<number[]>([]);
  const [recordedUrl, setRecordedUrl] = useState<string | null>(null);
  const [micError, setMicError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    clarity: number;
    wpm: number;
    message: string;
    hasSpeech: boolean;
  } | null>(null);

  const monitorRef = useRef<AudioMonitorHandle | null>(null);
  const startTimeRef = useRef<number>(0);
  const statsRef = useRef<AcousticStats>(createEmptyStats());

  const exercise = pack.practiceExercises[selectedIdx] || pack.practiceExercises[0];

  const stopPractice = async (completed: boolean) => {
    const handle = monitorRef.current;
    monitorRef.current = null;
    setIsRecording(false);
    setBars([]);

    if (handle) {
      const blob = await handle.stop();
      if (blob && blob.size > 0) {
        setRecordedUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return URL.createObjectURL(blob);
        });
      }
    }

    if (completed) {
      const elapsedSec = Math.max(0.5, (Date.now() - startTimeRef.current) / 1000);
      const scored = computeAcousticScore(
        statsRef.current,
        elapsedSec,
        exercise.targetDurationSec
      );
      setFeedback(scored);
      if (scored.hasSpeech) {
        onLogPractice(scored.clarity, scored.wpm, `Practice: ${exercise.type}`);
      }
    }
  };

  const toggleRecording = async () => {
    if (isRecording) {
      await stopPractice(true);
      return;
    }

    setFeedback(null);
    setMicError(null);
    statsRef.current = createEmptyStats();
    startTimeRef.current = Date.now();

    try {
      setIsRecording(true);
      monitorRef.current = await startAudioMonitor((b, rms) => {
        setBars(b);
        const s = statsRef.current;
        s.totalFrames += 1;
        if (rms > s.peakRms) s.peakRms = rms;

        const isVoiced = rms > 0.018;
        if (isVoiced) {
          s.voicedFrames += 1;
          s.voicedRmsValues.push(rms);
          if (!s.wasInVoice) {
            s.burstCount += 1;
          }
        }
        s.wasInVoice = isVoiced;

        if (rms > 0.42) {
          s.noisyFrames += 1;
        }
      });
    } catch {
      setIsRecording(false);
      setMicError(
        'Microphone access is required to score speech practice. Please allow mic access in your browser.'
      );
    }
  };

  return (
    <div className="space-y-6">
      <div className="high-contrast-card rounded-3xl p-5 md:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-extrabold text-slate-900">
              Guided Speech Practice ({pack.nativeName})
            </h2>
            <p className="text-sm font-medium text-slate-600">
              Real-time acoustic scoring of breath steadiness, duration, and clarity.
            </p>
          </div>
          <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-bold text-brand-700">
            Baseline Pace: {baselineWpm} WPM
          </span>
        </div>

        {/* Exercise Selector */}
        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          {pack.practiceExercises.map((ex, idx) => (
            <button
              key={ex.id}
              onClick={() => {
                if (isRecording) stopPractice(false);
                setSelectedIdx(idx);
                setFeedback(null);
              }}
              className={`rounded-2xl border-2 p-4 text-left transition ${
                selectedIdx === idx
                  ? 'border-brand-500 bg-brand-50'
                  : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              <span className="text-xs font-extrabold uppercase tracking-wider text-brand-700">
                {ex.type}
              </span>
              <div className="mt-1 text-base font-extrabold text-slate-900">
                {ex.prompt}
              </div>
            </button>
          ))}
        </div>

        {/* Active Exercise Card */}
        <div className="mt-6 rounded-3xl border-2 border-slate-200 bg-slate-50 p-6 text-center">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Target Duration: ~{exercise.targetDurationSec}s
          </p>
          <p className="mt-2 text-3xl font-extrabold text-slate-900">
            {exercise.prompt}
          </p>
          <p className="mt-2 text-sm font-semibold text-brand-700">
            {exercise.phoneticGuide}
          </p>
          <p className="mt-1 text-xs font-medium text-slate-600">
            Tip: {exercise.tip}
          </p>

          <div className="mt-4 flex flex-wrap justify-center gap-3">
            <button
              onClick={() =>
                speakText(exercise.prompt, language, { rate: 0.78, volume: 1 })
              }
              className="flex min-h-[48px] items-center gap-2 rounded-2xl border-2 border-slate-300 bg-white px-4 text-sm font-bold text-slate-800 hover:bg-slate-100"
            >
              <Volume2 className="h-5 w-5 text-brand-500" />
              Hear Model Voice
            </button>

            <button
              onClick={toggleRecording}
              className={`flex min-h-[48px] items-center gap-2 rounded-2xl px-6 text-sm font-bold text-white shadow ${
                isRecording
                  ? 'bg-rose-600 hover:bg-rose-700'
                  : 'bg-brand-500 hover:bg-brand-600'
              }`}
            >
              {isRecording ? (
                <>
                  <MicOff className="h-5 w-5" />
                  Stop & Score
                </>
              ) : (
                <>
                  <Mic className="h-5 w-5" />
                  Start Exercise
                </>
              )}
            </button>
          </div>

          <div className="mt-5">
            <Waveform bars={bars} isListening={isRecording} />
          </div>

          {micError && (
            <div className="mt-4 flex items-center justify-center gap-2 rounded-2xl bg-amber-50 p-3 text-xs font-bold text-amber-900">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {micError}
            </div>
          )}

          {recordedUrl && (
            <div className="mt-4 flex flex-wrap items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-2.5">
              <span className="text-xs font-bold text-slate-700">
                Your Practice Recording:
              </span>
              <audio controls src={recordedUrl} className="h-9 max-w-xs" />
            </div>
          )}

          {feedback && (
            <div
              className={`mt-4 rounded-2xl border-2 p-4 text-left ${
                feedback.hasSpeech
                  ? 'border-emerald-400 bg-emerald-50'
                  : 'border-amber-400 bg-amber-50'
              }`}
            >
              <div
                className={`flex items-center gap-2 ${
                  feedback.hasSpeech ? 'text-emerald-900' : 'text-amber-950'
                }`}
              >
                {feedback.hasSpeech ? (
                  <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                ) : (
                  <AlertCircle className="h-5 w-5 text-amber-600" />
                )}
                <span className="text-base font-extrabold tabular-nums">
                  Clarity: {feedback.clarity}% • Pace: {feedback.wpm} WPM
                </span>
              </div>
              <p
                className={`mt-1 text-sm font-semibold ${
                  feedback.hasSpeech ? 'text-emerald-800' : 'text-amber-900'
                }`}
              >
                {feedback.message}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
