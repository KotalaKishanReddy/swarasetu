import {
  IntentCategory,
  LanguageCode,
  PersonalVocabItem,
  ReconstructionAlternative,
  ReconstructionResult,
} from '../types';

interface IntentPattern {
  id: string;
  keywords: string[];
  category: IntentCategory;
  outputs: Record<
    LanguageCode,
    { nativeText: string; mixedText: string; englishText: string }
  >;
}

const CONTEXT_HELPER_TOKENS = new Set([
  'naaku',
  'naku',
  'nannu',
  'maa',
  'kavali',
  'kavale',
  'undi',
  'cheyandi',
  'pilavandi',
  'mujhe',
  'mere',
  'chahiye',
  'ho',
  'raha',
  'hai',
  'bulaiye',
  'karein',
  'enakku',
  'ennai',
  'venum',
  'irukku',
  'pannunga',
  'i',
  'want',
  'need',
  'please',
  'am',
  'having',
  'my',
  'the',
  'to',
  'go',
  'some',
]);

const FILLER_ONLY_TOKENS = new Set(['uh', 'uhh', 'um', 'umm', 'ah', 'ahh', 'eh', 'mm']);

const INTENT_PATTERNS: IntentPattern[] = [
  {
    id: 'emergency_chest_breath',
    keywords: [
      'chest pain',
      'breath',
      'breathing',
      'cant breathe',
      "can't breathe",
      'heart',
      'stroke',
      'fell',
      'fall',
      'numb',
      'emergency',
      '112',
      'ambulance',
      'ఛాతీ నొప్పి',
      'ఊపిరి',
      'అత్యవసరం',
      'सीने में दर्द',
      'सांस',
      'आपातकालीन',
      'मदद',
      'நெஞ்சு வலி',
      'மூச்சு',
      'அவசரம்',
    ],
    category: 'emergency',
    outputs: {
      'te-IN': {
        nativeText: 'అత్యవసర సహాయం కావాలి! దయచేసి 112 కు కాల్ చేయండి.',
        mixedText: 'Emergency help kavali! Please 112 call cheyandi.',
        englishText: 'I need emergency help! Please call 112.',
      },
      'hi-IN': {
        nativeText: 'आपातकालीन मदद चाहिए! कृपया 112 पर कॉल करें।',
        mixedText: 'Emergency help chahiye! Please 112 call karein.',
        englishText: 'I need emergency help! Please call 112.',
      },
      'ta-IN': {
        nativeText: 'அவசர உதவி தேவை! தயவுசெய்து 112 ஐ அழைக்கவும்.',
        mixedText: 'Emergency help venum! Please 112 call pannunga.',
        englishText: 'I need emergency help! Please call 112.',
      },
      'en-IN': {
        nativeText: 'I need emergency help! Please call 112.',
        mixedText: 'I need emergency help! Please call 112.',
        englishText: 'I need emergency help! Please call 112.',
      },
    },
  },
  {
    id: 'water',
    keywords: [
      'water',
      'neellu',
      'nillu',
      'neelu',
      'నీళ్లు',
      'మంచినీళ్లు',
      'paani',
      'pani',
      'पानी',
      'thanneer',
      'tanni',
      'தண்ணீர்',
      'thirsty',
      'దాహం',
      'प्यास',
      'தாகம்',
    ],
    category: 'needs',
    outputs: {
      'te-IN': {
        nativeText: 'నాకు నీళ్లు కావాలి.',
        mixedText: 'Naaku water kavali.',
        englishText: 'I want water.',
      },
      'hi-IN': {
        nativeText: 'मुझे पानी चाहिए।',
        mixedText: 'Mujhe water chahiye.',
        englishText: 'I want water.',
      },
      'ta-IN': {
        nativeText: 'எனக்கு தண்ணீர் வேண்டும்.',
        mixedText: 'Enakku water venum.',
        englishText: 'I want water.',
      },
      'en-IN': {
        nativeText: 'I want water, please.',
        mixedText: 'I want water, please.',
        englishText: 'I want water, please.',
      },
    },
  },
  {
    id: 'pain',
    keywords: [
      'pain',
      'noppi',
      'నొప్పి',
      'బాధ',
      'dard',
      'दर्द',
      'vali',
      'வலி',
      'hurt',
      'ache',
      'headache',
    ],
    category: 'medical',
    outputs: {
      'te-IN': {
        nativeText: 'నాకు నొప్పిగా ఉంది.',
        mixedText: 'Naaku pain ga undi.',
        englishText: 'I am in pain.',
      },
      'hi-IN': {
        nativeText: 'मुझे दर्द हो रहा है।',
        mixedText: 'Mujhe pain ho raha hai.',
        englishText: 'I am having pain.',
      },
      'ta-IN': {
        nativeText: 'எனக்கு வலி உள்ளது.',
        mixedText: 'Enakku pain irukku.',
        englishText: 'I am in pain.',
      },
      'en-IN': {
        nativeText: 'I am having pain.',
        mixedText: 'I am having pain.',
        englishText: 'I am having pain.',
      },
    },
  },
  {
    id: 'doctor',
    keywords: [
      'doctor',
      'nurse',
      'medicine',
      'tablet',
      'pill',
      'డాక్టర్',
      'మందు',
      'डॉक्टर',
      'दवा',
      'மருத்துவர்',
      'மருந்து',
    ],
    category: 'medical',
    outputs: {
      'te-IN': {
        nativeText: 'దయచేసి డాక్టర్‌ను పిలవండి.',
        mixedText: 'Please doctor ni pilavandi.',
        englishText: 'Please call the doctor.',
      },
      'hi-IN': {
        nativeText: 'कृपया डॉक्टर को बुलाइए।',
        mixedText: 'Please doctor ko bulaiye.',
        englishText: 'Please call the doctor.',
      },
      'ta-IN': {
        nativeText: 'தயவுசெய்து மருத்துவரை அழையுங்கள்.',
        mixedText: 'Please doctor-ai azhaiyungal.',
        englishText: 'Please call the doctor.',
      },
      'en-IN': {
        nativeText: 'Please call the doctor.',
        mixedText: 'Please call the doctor.',
        englishText: 'Please call the doctor.',
      },
    },
  },
  {
    id: 'washroom',
    keywords: [
      'washroom',
      'toilet',
      'bathroom',
      'restroom',
      'వాష్‌రూమ్',
      'బాత్రూమ్',
      'वॉशरूम',
      'बाथरूम',
      'கழிப்பறை',
    ],
    category: 'needs',
    outputs: {
      'te-IN': {
        nativeText: 'నన్ను వాష్‌రూమ్‌కు తీసుకెళ్లండి.',
        mixedText: 'Nannu washroom ki teesukellandi.',
        englishText: 'Please take me to the washroom.',
      },
      'hi-IN': {
        nativeText: 'मुझे वॉशरूम जाना है।',
        mixedText: 'Mujhe washroom jaana hai.',
        englishText: 'I need to use the washroom.',
      },
      'ta-IN': {
        nativeText: 'என்னை கழிப்பறைக்கு அழைத்துச் செல்லுங்கள்.',
        mixedText: 'Ennai washroom-kku azhaithu sellungal.',
        englishText: 'Please take me to the washroom.',
      },
      'en-IN': {
        nativeText: 'I need to go to the washroom.',
        mixedText: 'I need to go to the washroom.',
        englishText: 'I need to go to the washroom.',
      },
    },
  },
  {
    id: 'food',
    keywords: [
      'food',
      'eat',
      'hungry',
      'annam',
      'tiffin',
      'భోజనం',
      'ఆకలి',
      'khana',
      'bhookh',
      'खाना',
      'भूख',
      'saapadu',
      'pasi',
      'சாப்பாடு',
      'பசி',
    ],
    category: 'needs',
    outputs: {
      'te-IN': {
        nativeText: 'నాకు ఆకలిగా ఉంది, భోజనం కావాలి.',
        mixedText: 'Naaku hungry ga undi, food kavali.',
        englishText: 'I am hungry, I would like food.',
      },
      'hi-IN': {
        nativeText: 'मुझे भूख लगी है, खाना चाहिए।',
        mixedText: 'Mujhe bhookh lagi hai, food chahiye.',
        englishText: 'I am hungry, I would like food.',
      },
      'ta-IN': {
        nativeText: 'எனக்கு பசிக்கிறது, சாப்பாடு வேண்டும்.',
        mixedText: 'Enakku pasikkuthu, food venum.',
        englishText: 'I am hungry, I would like food.',
      },
      'en-IN': {
        nativeText: 'I am hungry, I would like some food.',
        mixedText: 'I am hungry, I would like some food.',
        englishText: 'I am hungry, I would like some food.',
      },
    },
  },
  {
    id: 'family',
    keywords: [
      'family',
      'amma',
      'nanna',
      'maa',
      'papa',
      'son',
      'daughter',
      'phone',
      'కుటుంబం',
      'అమ్మ',
      'నాన్న',
      'परिवार',
      'माँ',
      'குடும்பம்',
      'அம்மா',
    ],
    category: 'general',
    outputs: {
      'te-IN': {
        nativeText: 'దయచేసి మా కుటుంబానికి ఫోన్ చేయండి.',
        mixedText: 'Please maa family ki phone cheyandi.',
        englishText: 'Please call my family.',
      },
      'hi-IN': {
        nativeText: 'कृपया मेरे परिवार को फोन करें।',
        mixedText: 'Please mere family ko phone karein.',
        englishText: 'Please call my family.',
      },
      'ta-IN': {
        nativeText: 'தயவுசெய்து என் குடும்பத்தினருக்கு அழைக்கவும்.',
        mixedText: 'Please en family-kku call pannunga.',
        englishText: 'Please call my family.',
      },
      'en-IN': {
        nativeText: 'Please call my family.',
        mixedText: 'Please call my family.',
        englishText: 'Please call my family.',
      },
    },
  },
];

/**
 * Collapses dysarthric fragmentation, prolonged vowels, and filler pauses:
 * e.g., "Na...ku...nee...llu...ka...vali." -> "naku neellu kavali"
 */
export function normalizeFragmentedSpeech(raw: string): {
  cleaned: string;
  fragmentationRatio: number;
} {
  const ellipsisCount = (raw.match(/\.{2,}|…|-/g) || []).length;
  const cleaned = raw
    .replace(/\.{2,}|…/g, '')
    .replace(/\s*-\s*/g, '')
    .replace(/(.)\1{2,}/gi, '$1$1')
    .replace(/\s+/g, ' ')
    .trim();

  const words = cleaned.split(' ').filter(Boolean);
  const fragmentationRatio =
    words.length > 0 ? Math.min(1, ellipsisCount / (words.length + 1)) : 0;

  return { cleaned, fragmentationRatio };
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[\s,.;!?'"()]+/)
    .filter(Boolean);
}

/**
 * Word-boundary & syllable-collapsed keyword matcher to prevent false substrings
 * like "pain" matching "paint" or "eat" matching "great".
 */
function keywordMatches(
  kw: string,
  tokens: string[],
  lower: string,
  compact: string
): boolean {
  const kwLower = kw.toLowerCase();
  if (kwLower.includes(' ')) {
    return lower.includes(kwLower);
  }
  const isAscii = /^[a-z0-9']+$/i.test(kwLower);
  if (isAscii) {
    if (tokens.includes(kwLower)) return true;
    // Allow syllable-collapsed match only for longer dysarthric words (>= 5 chars)
    return kwLower.length >= 5 && compact.includes(kwLower);
  }
  return lower.includes(kwLower) || compact.includes(kwLower);
}

export function reconstructSpeech(
  rawInput: string,
  language: LanguageCode,
  personalVocab: PersonalVocabItem[],
  sttConfidence?: number
): ReconstructionResult {
  const { cleaned, fragmentationRatio } = normalizeFragmentedSpeech(rawInput);
  const lower = cleaned.toLowerCase();
  const compact = lower.replace(/\s+/g, '');
  const tokens = tokenize(cleaned);

  const hasCloudKey = Boolean(
    import.meta.env.VITE_OPENAI_API_KEY || import.meta.env.VITE_GEMINI_API_KEY
  );
  const engineLabel = hasCloudKey
    ? 'Hybrid On-Device + Cloud Engine'
    : 'Local On-Device Phonetic Engine (No API Key Required)';

  // Handle pure filler / empty utterances honestly
  const meaningfulTokens = tokens.filter((t) => !FILLER_ONLY_TOKENS.has(t));
  if (meaningfulTokens.length === 0) {
    return {
      rawTranscript: rawInput,
      nativeText: cleaned || rawInput.trim(),
      mixedText: cleaned || rawInput.trim(),
      englishText: cleaned || rawInput.trim(),
      confidence: 28,
      category: 'general',
      needsConfirmation: true,
      isEmergency: false,
      languageUncertain: true,
      alternatives: [
        { ...INTENT_PATTERNS[1].outputs[language], confidence: 52, category: 'needs' },
        { ...INTENT_PATTERNS[2].outputs[language], confidence: 48, category: 'medical' },
      ],
      detectedTokens: tokens,
      engineLabel,
    };
  }

  // 1. Check Personal Vocabulary first
  const vocabMatch = personalVocab.find((item) => {
    const pattern = item.spokenPattern.toLowerCase().replace(/\.{2,}/g, '').trim();
    return (
      pattern.length > 0 &&
      (lower.includes(pattern) || compact.includes(pattern.replace(/\s+/g, '')))
    );
  });

  if (vocabMatch) {
    const isMedicalOrEmergency =
      vocabMatch.category === 'medical' || vocabMatch.category === 'emergency';
    const conf = Math.max(
      50,
      Math.min(96, Math.round((sttConfidence ?? 0.9) * 100 - fragmentationRatio * 12))
    );
    return {
      rawTranscript: rawInput,
      nativeText: vocabMatch.preferredText,
      mixedText: vocabMatch.preferredText,
      englishText: vocabMatch.englishMeaning || vocabMatch.preferredText,
      confidence: conf,
      category: vocabMatch.category,
      needsConfirmation: isMedicalOrEmergency || conf < 75,
      isEmergency: vocabMatch.category === 'emergency',
      languageUncertain: false,
      alternatives: [],
      detectedTokens: tokens,
      engineLabel: `${engineLabel} • Personal Vocab Match`,
    };
  }

  // 2. Match against clinical/daily intent patterns
  let bestPattern: IntentPattern | null = null;
  let bestScore = 0;

  for (const pattern of INTENT_PATTERNS) {
    let hits = 0;
    for (const kw of pattern.keywords) {
      if (keywordMatches(kw, tokens, lower, compact)) {
        hits += 1;
      }
    }
    if (hits > bestScore) {
      bestScore = hits;
      bestPattern = pattern;
    }
  }

  if (bestPattern && bestScore > 0) {
    const out = bestPattern.outputs[language];

    // Calculate token coverage (how much of the utterance is explained by matched + helper tokens)
    const explainedCount = tokens.filter(
      (t) =>
        CONTEXT_HELPER_TOKENS.has(t) ||
        bestPattern!.keywords.some((kw) => kw.toLowerCase() === t)
    ).length;
    const coverageRatio = tokens.length > 0 ? explainedCount / tokens.length : 0.5;

    const sttBase = sttConfidence !== undefined ? sttConfidence * 100 : 88;
    const rawConfidence =
      sttBase * 0.6 +
      coverageRatio * 34 +
      Math.min(8, bestScore * 4) -
      fragmentationRatio * 24;

    const adjustedConfidence = Math.max(25, Math.min(96, Math.round(rawConfidence)));
    const isEmergency = bestPattern.category === 'emergency';
    const isMedical = bestPattern.category === 'medical';
    const needsConfirmation =
      adjustedConfidence < 75 || isMedical || isEmergency;

    const alternatives: ReconstructionAlternative[] = INTENT_PATTERNS.filter(
      (p) => p.id !== bestPattern?.id
    )
      .slice(0, 2)
      .map((p) => ({
        ...p.outputs[language],
        confidence: Math.max(30, adjustedConfidence - 22),
        category: p.category,
      }));

    return {
      rawTranscript: rawInput,
      nativeText: out.nativeText,
      mixedText: out.mixedText,
      englishText: out.englishText,
      confidence: adjustedConfidence,
      category: bestPattern.category,
      needsConfirmation,
      isEmergency,
      languageUncertain: false,
      alternatives: [
        {
          ...out,
          confidence: adjustedConfidence,
          category: bestPattern.category,
        },
        ...alternatives,
      ],
      detectedTokens: tokens,
      engineLabel,
    };
  }

  // 3. General speech (no clinical template matched): preserve user's words & score honestly
  const isCleanGeneral =
    meaningfulTokens.length >= 2 &&
    fragmentationRatio < 0.15 &&
    (sttConfidence ?? 0.85) >= 0.78;

  const sttBase = sttConfidence !== undefined ? sttConfidence * 100 : 84;
  const generalConfidence = Math.max(
    20,
    Math.min(
      92,
      Math.round(
        sttBase -
          fragmentationRatio * 32 -
          (meaningfulTokens.length < 2 ? 22 : 0)
      )
    )
  );

  const fallbackAlternatives: ReconstructionAlternative[] = [
    {
      ...INTENT_PATTERNS[1].outputs[language],
      confidence: 52,
      category: 'needs',
    },
    {
      ...INTENT_PATTERNS[2].outputs[language],
      confidence: 48,
      category: 'medical',
    },
  ];

  return {
    rawTranscript: rawInput,
    nativeText: cleaned || rawInput.trim(),
    mixedText: cleaned || rawInput.trim(),
    englishText: cleaned || rawInput.trim(),
    confidence: generalConfidence,
    category: 'general',
    needsConfirmation: !isCleanGeneral || generalConfidence < 75,
    isEmergency: false,
    languageUncertain: meaningfulTokens.length <= 1 && cleaned.length < 5,
    alternatives: fallbackAlternatives,
    detectedTokens: tokens,
    engineLabel,
  };
}
