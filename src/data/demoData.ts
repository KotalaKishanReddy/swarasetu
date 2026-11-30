import { PersonalVocabItem, ProgressPoint } from '../types';

export const SIMULATED_PROGRESS_HISTORY: ProgressPoint[] = [
  {
    date: 'Day 1 (Baseline)',
    clarity: 54,
    rateWpm: 38,
    isSimulatedDemo: true,
    note: 'Initial 3-phrase calibration',
  },
  {
    date: 'Day 3',
    clarity: 59,
    rateWpm: 42,
    isSimulatedDemo: true,
  },
  {
    date: 'Day 6',
    clarity: 66,
    rateWpm: 47,
    isSimulatedDemo: true,
  },
  {
    date: 'Day 9',
    clarity: 72,
    rateWpm: 52,
    isSimulatedDemo: true,
  },
  {
    date: 'Day 12',
    clarity: 76,
    rateWpm: 56,
    isSimulatedDemo: true,
  },
  {
    date: 'Day 14',
    clarity: 69,
    rateWpm: 49,
    isSimulatedDemo: true,
    note: 'Slight dip noticed vs Day 12',
  },
];

export const DEFAULT_PERSONAL_VOCAB: PersonalVocabItem[] = [
  {
    id: 'voc-1',
    spokenPattern: 'ram...esh',
    preferredText: 'రమేష్ (Ramesh)',
    englishMeaning: 'Call Ramesh (Son)',
    language: 'te-IN',
    category: 'general',
    createdAt: '2026-11-28',
    uses: 6,
  },
  {
    id: 'voc-2',
    spokenPattern: 'na...ku nee...llu',
    preferredText: 'నాకు నీళ్లు కావాలి.',
    englishMeaning: 'I want water.',
    language: 'te-IN',
    category: 'needs',
    createdAt: '2026-11-29',
    uses: 11,
  },
];
