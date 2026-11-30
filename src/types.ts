export type LanguageCode = 'te-IN' | 'hi-IN' | 'ta-IN' | 'en-IN';

export type UserRole = 'patient' | 'caregiver' | 'therapist';

export type TabId = 'speak' | 'practice' | 'progress' | 'privacy';

export type IntentCategory = 'general' | 'needs' | 'medical' | 'emergency';

export interface QuickPhrase {
  id: string;
  label: string;
  nativeText: string;
  mixedText: string;
  englishText: string;
  category: IntentCategory;
  icon: 'water' | 'pain' | 'help' | 'doctor' | 'washroom' | 'family';
}

export interface PracticeExercise {
  id: string;
  type: 'vowel' | 'word' | 'phrase';
  prompt: string;
  phoneticGuide: string;
  targetDurationSec: number;
  tip: string;
}

export interface LanguagePack {
  code: LanguageCode;
  name: string;
  nativeName: string;
  welcomePrompt: string;
  listeningPrompt: string;
  noiseWarning: string;
  calibrationPhrases: string[];
  quickPhrases: QuickPhrase[];
  practiceExercises: PracticeExercise[];
}

export interface ReconstructionAlternative {
  nativeText: string;
  mixedText: string;
  englishText: string;
  confidence: number;
  category: IntentCategory;
}

export interface ReconstructionResult {
  rawTranscript: string;
  nativeText: string;
  mixedText: string;
  englishText: string;
  confidence: number;
  category: IntentCategory;
  needsConfirmation: boolean;
  isEmergency: boolean;
  languageUncertain: boolean;
  alternatives: ReconstructionAlternative[];
  detectedTokens: string[];
  engineLabel: string;
}

export interface PersonalVocabItem {
  id: string;
  spokenPattern: string;
  preferredText: string;
  englishMeaning: string;
  language: LanguageCode;
  category: IntentCategory;
  createdAt: string;
  uses: number;
}

export interface ProgressPoint {
  date: string;
  clarity: number; // 0-100
  rateWpm: number;
  isSimulatedDemo: boolean;
  note?: string;
}

export interface QueuedSyncItem {
  id: string;
  type: 'utterance' | 'vocab' | 'practice';
  summary: string;
  createdAt: string;
}
