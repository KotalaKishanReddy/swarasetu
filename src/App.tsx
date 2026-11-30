import React, { Suspense, lazy, useEffect, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import {
  Activity,
  Dumbbell,
  Mic,
  PhoneCall,
  Shield,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { DEFAULT_PERSONAL_VOCAB, SIMULATED_PROGRESS_HISTORY } from './data/demoData';
import { LANGUAGE_LIST, LANGUAGE_PACKS } from './data/languages';
import {
  IntentCategory,
  LanguageCode,
  PersonalVocabItem,
  ProgressPoint,
  QueuedSyncItem,
  TabId,
  UserRole,
} from './types';
import { OnboardingModal } from './components/OnboardingModal';
import { SpeakTab } from './components/SpeakTab';
import { speakText } from './engines/speechEngine';

const PracticeTab = lazy(() =>
  import('./components/PracticeTab').then((m) => ({ default: m.PracticeTab }))
);
const ProgressTab = lazy(() =>
  import('./components/ProgressTab').then((m) => ({ default: m.ProgressTab }))
);
const RolePrivacyTab = lazy(() =>
  import('./components/RolePrivacyTab').then((m) => ({ default: m.RolePrivacyTab }))
);

const STORAGE_KEY = 'swarasetu_state_v1';

interface PersistedState {
  onboarded: boolean;
  consentGiven: boolean;
  language: LanguageCode;
  role: UserRole;
  baselineWpm: number;
  personalVocab: PersonalVocabItem[];
  progressHistory: ProgressPoint[];
  syncQueue: QueuedSyncItem[];
}

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw) as PersistedState;
    }
  } catch {
    // ignore storage errors
  }
  return {
    onboarded: false,
    consentGiven: true,
    language: 'te-IN',
    role: 'patient',
    baselineWpm: 44,
    personalVocab: DEFAULT_PERSONAL_VOCAB,
    progressHistory: SIMULATED_PROGRESS_HISTORY,
    syncQueue: [],
  };
}

export function App() {
  const [state, setState] = useState<PersistedState>(loadInitialState);
  const [activeTab, setActiveTab] = useState<TabId>('speak');
  const [showOnboarding, setShowOnboarding] = useState(!state.onboarded);
  const [browserOnline, setBrowserOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [simulateOffline, setSimulateOffline] = useState(false);

  const isOffline = !browserOnline || simulateOffline;

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota errors
    }
  }, [state]);

  useEffect(() => {
    const handleOnline = () => setBrowserOnline(true);
    const handleOffline = () => setBrowserOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Auto-sync queued items when back online
  useEffect(() => {
    if (!isOffline && state.syncQueue.length > 0) {
      const timer = window.setTimeout(() => {
        setState((prev) => ({ ...prev, syncQueue: [] }));
      }, 1800);
      return () => window.clearTimeout(timer);
    }
  }, [isOffline, state.syncQueue.length]);

  const queueOrRecord = (
    type: QueuedSyncItem['type'],
    summary: string,
    clarity?: number,
    wpm?: number
  ) => {
    setState((prev) => {
      const nextHistory =
        clarity !== undefined && wpm !== undefined
          ? [
              ...prev.progressHistory,
              {
                date: `Live #${prev.progressHistory.length + 1}`,
                clarity,
                rateWpm: wpm,
                isSimulatedDemo: false,
                note: summary,
              },
            ].slice(-12)
          : prev.progressHistory;

      const nextQueue = isOffline
        ? [
            ...prev.syncQueue,
            {
              id: `q-${Date.now()}`,
              type,
              summary,
              createdAt: new Date().toISOString(),
            },
          ]
        : prev.syncQueue;

      return {
        ...prev,
        progressHistory: nextHistory,
        syncQueue: nextQueue,
      };
    });
  };

  const handleSaveVocab = (
    spokenPattern: string,
    preferredText: string,
    englishMeaning: string,
    category: IntentCategory = 'general'
  ) => {
    setState((prev) => {
      const exists = prev.personalVocab.some(
        (v) => v.spokenPattern.toLowerCase() === spokenPattern.toLowerCase()
      );
      if (exists) return prev;
      const newItem: PersonalVocabItem = {
        id: `voc-${Date.now()}`,
        spokenPattern,
        preferredText,
        englishMeaning,
        language: prev.language,
        category,
        createdAt: new Date().toISOString().slice(0, 10),
        uses: 1,
      };
      return {
        ...prev,
        personalVocab: [newItem, ...prev.personalVocab],
      };
    });
    if (isOffline) {
      queueOrRecord('vocab', `Saved "${preferredText}"`);
    }
  };

  const handleExportData = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `swarasetu-export-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDeleteAllData = () => {
    localStorage.removeItem(STORAGE_KEY);
    setState({
      onboarded: false,
      consentGiven: false,
      language: 'te-IN',
      role: 'patient',
      baselineWpm: 44,
      personalVocab: [],
      progressHistory: SIMULATED_PROGRESS_HISTORY,
      syncQueue: [],
    });
    setShowOnboarding(true);
  };

  const tabs: { id: TabId; label: string; icon: React.ReactNode }[] = [
    { id: 'speak', label: 'Speak', icon: <Mic className="h-5 w-5" /> },
    { id: 'practice', label: 'Practice', icon: <Dumbbell className="h-5 w-5" /> },
    { id: 'progress', label: 'Progress', icon: <Activity className="h-5 w-5" /> },
    { id: 'privacy', label: 'Role & Privacy', icon: <Shield className="h-5 w-5" /> },
  ];

  return (
    <MotionConfig reducedMotion="user">
    <div className="min-h-screen bg-[#F6F8FB] pb-24 text-slate-900 md:pb-10">
      {showOnboarding && (
        <OnboardingModal
          initialLanguage={state.language}
          onComplete={(lang, wpm) => {
            setState((prev) => ({
              ...prev,
              onboarded: true,
              consentGiven: true,
              language: lang,
              baselineWpm: wpm,
            }));
            setShowOnboarding(false);
          }}
          onSkipAll={(lang) => {
            setState((prev) => ({
              ...prev,
              onboarded: true,
              language: lang,
            }));
            setShowOnboarding(false);
          }}
        />
      )}

      {/* High-Contrast Header */}
      <header className="sticky top-0 z-30 border-b-2 border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-500 text-lg font-extrabold text-white shadow">
              స్వ
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-extrabold tracking-tight text-slate-900 md:text-xl">
                  SwaraSetu
                </h1>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-extrabold uppercase text-slate-700">
                  {state.role}
                </span>
              </div>
              <p className="text-xs font-semibold text-slate-500">
                built by Team Aparajitha • {LANGUAGE_PACKS[state.language].nativeName}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Language Quick Switcher */}
            <select
              aria-label="Select language"
              value={state.language}
              onChange={(e) =>
                setState((prev) => ({
                  ...prev,
                  language: e.target.value as LanguageCode,
                }))
              }
              className="rounded-xl border-2 border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-800"
            >
              {LANGUAGE_LIST.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.nativeName} ({l.name})
                </option>
              ))}
            </select>

            {/* Offline Mode Badge & Toggle */}
            <button
              onClick={() => setSimulateOffline((o) => !o)}
              title="Toggle Offline Mode preview"
              className={`flex items-center gap-1.5 rounded-xl border-2 px-3 py-1.5 text-xs font-bold transition ${
                isOffline
                  ? 'border-amber-500 bg-amber-100 text-amber-950'
                  : 'border-emerald-200 bg-emerald-50 text-emerald-800'
              }`}
            >
              {isOffline ? (
                <>
                  <WifiOff className="h-3.5 w-3.5" />
                  Offline Mode
                  {state.syncQueue.length > 0 && ` (${state.syncQueue.length} queued)`}
                </>
              ) : (
                <>
                  <Wifi className="h-3.5 w-3.5" />
                  Online
                </>
              )}
            </button>

            <a
              href="tel:112"
              onClick={() =>
                speakText('Calling 112 emergency helpline.', 'en-IN', {
                  rate: 0.95,
                })
              }
              className="flex items-center gap-1.5 rounded-xl bg-red-600 px-3 py-1.5 text-xs font-extrabold text-white hover:bg-red-700"
            >
              <PhoneCall className="h-3.5 w-3.5" />
              112
            </a>
          </div>
        </div>

        {/* Desktop Top Tabs */}
        <nav
          aria-label="Primary navigation"
          className="mx-auto hidden max-w-5xl gap-2 px-4 pb-2.5 md:flex"
        >
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`flex items-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-extrabold transition ${
                activeTab === t.id
                  ? 'bg-brand-500 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              {t.icon}
              {t.label}
            </button>
          ))}
        </nav>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-5xl px-4 pt-6">
        {activeTab === 'speak' && (
          <SpeakTab
            language={state.language}
            onChangeLanguage={(lang) =>
              setState((prev) => ({ ...prev, language: lang }))
            }
            personalVocab={state.personalVocab}
            onSaveVocab={handleSaveVocab}
            onRecordUtterance={(clarity, wpm, summary) =>
              queueOrRecord('utterance', summary, clarity, wpm)
            }
            isOffline={isOffline}
          />
        )}

        <Suspense
          fallback={
            <div className="high-contrast-card rounded-3xl p-8 text-center text-sm font-bold text-slate-600">
              Loading view…
            </div>
          }
        >
          {activeTab === 'practice' && (
            <PracticeTab
              language={state.language}
              baselineWpm={state.baselineWpm}
              onLogPractice={(clarity, wpm, note) =>
                queueOrRecord('practice', note, clarity, wpm)
              }
            />
          )}

          {activeTab === 'progress' && (
            <ProgressTab
              history={state.progressHistory}
              baselineWpm={state.baselineWpm}
            />
          )}

          {activeTab === 'privacy' && (
            <RolePrivacyTab
              role={state.role}
              onChangeRole={(role) => setState((prev) => ({ ...prev, role }))}
              language={state.language}
              onChangeLanguage={(language) =>
                setState((prev) => ({ ...prev, language }))
              }
              personalVocab={state.personalVocab}
              onAddVocab={(spoken, preferred, english) =>
                handleSaveVocab(spoken, preferred, english, 'general')
              }
              onDeleteVocab={(id) =>
                setState((prev) => ({
                  ...prev,
                  personalVocab: prev.personalVocab.filter((v) => v.id !== id),
                }))
              }
              consentGiven={state.consentGiven}
              onToggleConsent={(consentGiven) =>
                setState((prev) => ({ ...prev, consentGiven }))
              }
              onRerunCalibration={() => setShowOnboarding(true)}
              onExportData={handleExportData}
              onDeleteAllData={handleDeleteAllData}
            />
          )}
        </Suspense>
      </main>

      {/* Mobile Bottom Tabs (High-Contrast Large Touch Targets) */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t-2 border-slate-200 bg-white md:hidden"
      >
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setActiveTab(t.id)}
            className={`flex min-h-[64px] flex-col items-center justify-center gap-1 text-xs font-extrabold ${
              activeTab === t.id ? 'text-brand-600' : 'text-slate-500'
            }`}
          >
            {t.icon}
            <span>{t.label}</span>
          </button>
        ))}
      </nav>
    </div>
    </MotionConfig>
  );
}

export default App;
