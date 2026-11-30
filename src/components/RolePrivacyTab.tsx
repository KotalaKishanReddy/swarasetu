import React, { useState } from 'react';
import {
  Download,
  KeyRound,
  Plus,
  RotateCcw,
  Shield,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { LANGUAGE_LIST } from '../data/languages';
import { LanguageCode, PersonalVocabItem, UserRole } from '../types';

interface RolePrivacyTabProps {
  role: UserRole;
  onChangeRole: (role: UserRole) => void;
  language: LanguageCode;
  onChangeLanguage: (lang: LanguageCode) => void;
  personalVocab: PersonalVocabItem[];
  onAddVocab: (spoken: string, preferred: string, english: string) => void;
  onDeleteVocab: (id: string) => void;
  consentGiven: boolean;
  onToggleConsent: (val: boolean) => void;
  onRerunCalibration: () => void;
  onExportData: () => void;
  onDeleteAllData: () => void;
}

const ROLE_DESCRIPTIONS: Record<UserRole, string> = {
  patient:
    'Large high-contrast buttons, voice-first controls, and quick-phrase cards.',
  caregiver:
    'Helps review saved family names, monitor daily communication needs, and trigger 112 alerts.',
  therapist:
    'Reviews baseline-compared clarity & WPM trends, calibration status, and non-diagnostic change notes.',
};

export const RolePrivacyTab: React.FC<RolePrivacyTabProps> = ({
  role,
  onChangeRole,
  language,
  onChangeLanguage,
  personalVocab,
  onAddVocab,
  onDeleteVocab,
  consentGiven,
  onToggleConsent,
  onRerunCalibration,
  onExportData,
  onDeleteAllData,
}) => {
  const [spokenInput, setSpokenInput] = useState('');
  const [preferredInput, setPreferredInput] = useState('');
  const [englishInput, setEnglishInput] = useState('');

  const hasCloudKey = Boolean(
    import.meta.env.VITE_OPENAI_API_KEY || import.meta.env.VITE_GEMINI_API_KEY
  );

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!spokenInput.trim() || !preferredInput.trim()) return;
    onAddVocab(
      spokenInput.trim(),
      preferredInput.trim(),
      englishInput.trim() || preferredInput.trim()
    );
    setSpokenInput('');
    setPreferredInput('');
    setEnglishInput('');
  };

  return (
    <div className="space-y-6">
      {/* Role Switcher */}
      <section className="high-contrast-card rounded-3xl p-5 md:p-6">
        <div className="flex items-center gap-2">
          <UserCheck className="h-5 w-5 text-brand-500" />
          <h2 className="text-lg font-extrabold text-slate-900">
            Active View & Role Switcher
          </h2>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {(['patient', 'caregiver', 'therapist'] as UserRole[]).map((r) => (
            <button
              key={r}
              onClick={() => onChangeRole(r)}
              className={`rounded-2xl border-2 p-4 text-left capitalize transition ${
                role === r
                  ? 'border-brand-500 bg-brand-50 text-brand-950'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
              }`}
            >
              <div className="text-base font-extrabold">{r}</div>
              <p className="mt-1 text-xs font-medium text-slate-600">
                {ROLE_DESCRIPTIONS[r]}
              </p>
            </button>
          ))}
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Primary Language
            </span>
            <div className="mt-1.5 flex flex-wrap gap-2">
              {LANGUAGE_LIST.map((l) => (
                <button
                  key={l.code}
                  onClick={() => onChangeLanguage(l.code)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-bold ${
                    language === l.code
                      ? 'bg-brand-500 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {l.nativeName} ({l.name})
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={onRerunCalibration}
            className="flex items-center gap-2 rounded-2xl border-2 border-brand-500 px-4 py-2.5 text-sm font-bold text-brand-700 hover:bg-brand-50"
          >
            <RotateCcw className="h-4 w-4" />
            Re-run 3-Phrase Calibration
          </button>
        </div>
      </section>

      {/* Personal Vocabulary Manager */}
      <section className="high-contrast-card rounded-3xl p-5 md:p-6">
        <h3 className="text-lg font-extrabold text-slate-900">
          Personal Vocabulary (Family Names & Daily Needs)
        </h3>
        <p className="text-sm font-medium text-slate-600">
          Confirmed corrections are saved here so SwaraSetu recognizes your
          personal words faster.
        </p>

        <form onSubmit={handleAdd} className="mt-4 grid gap-2 sm:grid-cols-4">
          <input
            type="text"
            aria-label="Spoken pattern"
            value={spokenInput}
            onChange={(e) => setSpokenInput(e.target.value)}
            placeholder='Spoken (e.g. "lak...shmi")'
            className="rounded-xl border-2 border-slate-200 px-3 py-2.5 text-sm font-medium"
          />
          <input
            type="text"
            aria-label="Preferred display text"
            value={preferredInput}
            onChange={(e) => setPreferredInput(e.target.value)}
            placeholder='Display (e.g. "లక్ష్మి (Lakshmi)")'
            className="rounded-xl border-2 border-slate-200 px-3 py-2.5 text-sm font-medium"
          />
          <input
            type="text"
            aria-label="English meaning"
            value={englishInput}
            onChange={(e) => setEnglishInput(e.target.value)}
            placeholder="English meaning"
            className="rounded-xl border-2 border-slate-200 px-3 py-2.5 text-sm font-medium"
          />
          <button
            type="submit"
            className="flex items-center justify-center gap-1.5 rounded-xl bg-brand-500 px-4 py-2.5 text-sm font-bold text-white hover:bg-brand-600"
          >
            <Plus className="h-4 w-4" />
            Add Word
          </button>
        </form>

        <div className="mt-4 divide-y divide-slate-200 rounded-2xl border border-slate-200">
          {personalVocab.length === 0 ? (
            <p className="p-4 text-sm font-medium text-slate-500">
              No personal vocabulary saved yet.
            </p>
          ) : (
            personalVocab.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 p-3.5"
              >
                <div>
                  <div className="text-sm font-extrabold text-slate-900">
                    {item.preferredText}
                  </div>
                  <div className="text-xs font-medium text-slate-500">
                    Pattern: “{item.spokenPattern}” • {item.englishMeaning}
                  </div>
                </div>
                <button
                  onClick={() => onDeleteVocab(item.id)}
                  aria-label={`Delete ${item.preferredText}`}
                  className="rounded-xl p-2 text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Privacy, Consent & API Key Status */}
      <section className="high-contrast-card rounded-3xl p-5 md:p-6">
        <div className="flex items-center gap-2">
          <Shield className="h-5 w-5 text-emerald-600" />
          <h3 className="text-lg font-extrabold text-slate-900">
            Privacy, Consent & Data Controls
          </h3>
        </div>

        <label className="mt-4 flex cursor-pointer items-center gap-3 rounded-2xl bg-slate-50 p-4">
          <input
            type="checkbox"
            checked={consentGiven}
            onChange={(e) => onToggleConsent(e.target.checked)}
            className="h-5 w-5 rounded border-slate-400 text-brand-600"
          />
          <span className="text-sm font-semibold text-slate-800">
            Voice & Local Storage Consent Active (all data stays in this browser
            unless exported).
          </span>
        </label>

        <div className="mt-4 flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs font-semibold text-slate-700">
          <KeyRound className="h-4 w-4 shrink-0 text-slate-500" />
          {hasCloudKey
            ? 'Optional Cloud API Key detected — hybrid enhancement enabled.'
            : 'Cloud API key not set — running 100% local on-device phonetic & Web Speech engine (no keys needed).'}
        </div>

        <div className="mt-4 flex flex-wrap gap-3">
          <button
            onClick={onExportData}
            className="flex min-h-[46px] items-center gap-2 rounded-2xl border-2 border-slate-300 px-4 text-sm font-bold text-slate-800 hover:bg-slate-100"
          >
            <Download className="h-4 w-4" />
            Export My Data (JSON)
          </button>
          <button
            onClick={onDeleteAllData}
            className="flex min-h-[46px] items-center gap-2 rounded-2xl border-2 border-rose-300 bg-rose-50 px-4 text-sm font-bold text-rose-800 hover:bg-rose-100"
          >
            <Trash2 className="h-4 w-4" />
            Delete All Local Data
          </button>
        </div>
      </section>
    </div>
  );
};
