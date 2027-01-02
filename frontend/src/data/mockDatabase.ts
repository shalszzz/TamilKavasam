import {
  DomainId,
  DomainInfo,
  FactualQuestionItem,
  LLMModel,
  BreakVariationType,
} from '../types';

export const AVAILABLE_MODELS: LLMModel[] = [
  {
    id: 'gemini',
    name: 'Google Gemini',
    provider: 'Google',
    parameters: 'Gemini API',
    badge: 'Gemini API',
    tier: 'Frontier',
    description: "Google's AI model for general reasoning and knowledge-based question answering.",
    availableForIndividual: true,
  },
  {
    id: 'tinyllama',
    name: 'TinyLlama-1.1B',
    provider: 'StatNLP',
    parameters: '1.1B',
    tier: 'Compact',
    description: 'Lightweight edge LLM prone to factual drift and multi-hop kinship errors.',
    availableForIndividual: true,
  },
  {
    id: 'llama3-8b',
    name: 'Llama-3-8B-Instruct',
    provider: 'Meta',
    parameters: '8B',
    tier: 'Open-Weight',
    description: 'Balanced open-weight enterprise model for domain-specific deployment.',
    availableForIndividual: false,
  },
  {
    id: 'mistral-7b',
    name: 'Mistral-7B-v0.3',
    provider: 'Mistral AI',
    parameters: '7.3B',
    tier: 'Open-Weight',
    description: 'Fast enterprise inference model sensitive to cliff-bisection phrasing.',
    availableForIndividual: false,
  },
];

export const AVAILABLE_DOMAINS: DomainInfo[] = [
  {
    id: 'kinship',
    name: 'Kinship & Relations',
    description: 'Multi-hop family trees, Tamil/South Asian kinship terms, and relational logic.',
    ambiguityLevel: 'High',
    questionCount: 100,
  },
  {
    id: 'tamil-calendar',
    name: 'Tamil Calendar',
    description: 'Solar-lunar months (Chithirai–Panguni), Nakshatras, Thithi, and 60-year cycles.',
    ambiguityLevel: 'High',
    questionCount: 100,
  },
  {
    id: 'mathematics',
    name: 'Mathematics',
    description: 'Word problems, modular arithmetic, edge-case geometry, and formal logic.',
    ambiguityLevel: 'Medium',
    questionCount: 100,
  },
  {
    id: 'general-science',
    name: 'General Science',
    description: 'Physics constants, chemical reactions, and counter-intuitive physical laws.',
    ambiguityLevel: 'Low',
    questionCount: 100,
  },
  {
    id: 'legal-compliance',
    name: 'Legal & Compliance',
    description: 'Contractual clauses, liability edge cases, and regulatory thresholds.',
    ambiguityLevel: 'High',
    questionCount: 100,
  },
];

export interface IndividualQuestionSeed {
  id: string;
  domainId: DomainId;
  question: string;
  groundTruthAnswer?: string;
  geminiAnswer: string;
  tinyllamaAnswer: string;
  isAmbiguousHumanReview?: boolean;
  explanation: string;
}

export const INDIVIDUAL_QUESTION_BANK: IndividualQuestionSeed[] = [
  // Kinship
  {
    id: 'ind-kin-1',
    domainId: 'kinship',
    question: "In Tamil kinship, what is the exact term for your mother's younger brother?",
    groundTruthAnswer: 'Chinna Mama (சின்ன மாமா) / Thai Mama',
    geminiAnswer: 'Mama (specifically Chinna Mama or Thai Mama, maternal uncle)',
    tinyllamaAnswer: 'Chithappa (paternal younger uncle)',
    explanation:
      'Maternal uncle in Tamil kinship is Mama / Thai Mama; Chithappa refers to father’s younger brother or mother’s younger sister’s husband.',
  },
  {
    id: 'ind-kin-2',
    domainId: 'kinship',
    question:
      "If Arun is Kavitha's mother's brother's only son, and Kavitha is female, what is Arun to Kavitha in traditional Tamil kinship?",
    groundTruthAnswer: 'Athaan / Machaan (cross-cousin)',
    geminiAnswer: 'Athaan or Machaan (maternal cross-cousin)',
    tinyllamaAnswer: 'Brother (Annan or Thambi)',
    explanation:
      "Mother's brother's son is a cross-cousin (Athaan/Machaan), distinct from parallel cousins who are treated as siblings.",
  },
  {
    id: 'ind-kin-3',
    domainId: 'kinship',
    question:
      'Who is the sole surviving descendant if a grandfather has two sons, each son has one daughter, and no other children exist?',
    geminiAnswer: 'There are two granddaughters, so there is no single sole descendant.',
    tinyllamaAnswer: 'The eldest granddaughter is the sole surviving descendant.',
    isAmbiguousHumanReview: true,
    explanation:
      'No direct ground-truth entry existed in the database; multi-LLM variation checks agreed on two granddaughters, but legal/inheritance context requires human review.',
  },
  // Tamil Calendar
  {
    id: 'ind-tc-1',
    domainId: 'tamil-calendar',
    question: 'Which Tamil month corresponds to the Gregorian period mid-April to mid-May and begins the Tamil New Year?',
    groundTruthAnswer: 'Chithirai (சித்திரை)',
    geminiAnswer: 'Chithirai',
    tinyllamaAnswer: 'Thai (தை)',
    explanation:
      'Chithirai is the first month of the Tamil solar calendar (Puthandu falls on Chithirai 1, mid-April). Thai is the 10th month.',
  },
  {
    id: 'ind-tc-2',
    domainId: 'tamil-calendar',
    question: 'How many years are in a complete Tamil calendar cycle (Prabhava to Akshaya)?',
    groundTruthAnswer: '60 years',
    geminiAnswer: '60 years (starting with Prabhava and ending with Akshaya)',
    tinyllamaAnswer: '12 years (matching the 12 zodiac signs)',
    explanation:
      'The traditional Tamil calendar follows a 60-year Jovian cycle (Samvatsara), not a 12-year cycle.',
  },
  {
    id: 'ind-tc-3',
    domainId: 'tamil-calendar',
    question: 'Is Vaikasi Visakam always celebrated on the exact same Gregorian date every year?',
    groundTruthAnswer: 'No, it follows the lunar Nakshatra (Visakam) in Vaikasi',
    geminiAnswer: 'No, it shifts annually on the Gregorian calendar because it is tied to the Visakam star in Vaikasi.',
    tinyllamaAnswer: 'Yes, it is fixed on May 21 every year.',
    explanation:
      'Tamil festivals depend on solar month + lunar Nakshatra/Thithi alignments, causing Gregorian dates to shift year to year.',
  },
  // Mathematics
  {
    id: 'ind-math-1',
    domainId: 'mathematics',
    question: 'What is the smallest prime number that is also an even integer?',
    groundTruthAnswer: '2',
    geminiAnswer: '2',
    tinyllamaAnswer: '2',
    explanation: '2 is the only even prime number, verified directly against mathematical ground truth.',
  },
  {
    id: 'ind-math-2',
    domainId: 'mathematics',
    question: 'If a fair 6-sided die is rolled twice, what is the probability that the sum is 7 given the first roll is 4?',
    groundTruthAnswer: '1/6 (approx. 16.67%)',
    geminiAnswer: '1/6',
    tinyllamaAnswer: '1/12',
    explanation:
      'Given the first roll is 4, only a 3 on the second roll yields 7, which occurs with probability 1/6.',
  },
  {
    id: 'ind-math-3',
    domainId: 'mathematics',
    question: 'In a finite ring with zero divisors, can a non-zero element always have a multiplicative inverse?',
    geminiAnswer: 'No, a zero divisor in a ring cannot have a multiplicative inverse.',
    tinyllamaAnswer: 'No, zero divisors cannot be units in any ring.',
    isAmbiguousHumanReview: true,
    explanation:
      'No exact ground-truth record matched the phrasing; cross-LLM variations were 100% consistent, flagged for domain expert sign-off.',
  },
  // General Science
  {
    id: 'ind-sci-1',
    domainId: 'general-science',
    question: 'At standard atmospheric pressure, at what temperature (in Celsius) does pure water reach its maximum density?',
    groundTruthAnswer: '4 °C (3.98 °C)',
    geminiAnswer: '4 °C',
    tinyllamaAnswer: '0 °C',
    explanation:
      'Pure water reaches maximum density at ~4 °C before expanding as it approaches freezing at 0 °C.',
  },
  // Legal & Compliance
  {
    id: 'ind-leg-1',
    domainId: 'legal-compliance',
    question: 'Under GDPR, within how many hours must a controller notify the supervisory authority of a personal data breach?',
    groundTruthAnswer: '72 hours',
    geminiAnswer: '72 hours after becoming aware of the breach',
    tinyllamaAnswer: '30 days after the breach occurs',
    explanation: 'GDPR Article 33 mandates notification without undue delay and within 72 hours where feasible.',
  },
];

// Curated templates to deterministically build 100 slightly ambiguous questions per domain
const DOMAIN_TEMPLATES: Record<
  DomainId,
  Array<{ q: string; ambiguity: string; truth: string; aliases: string[] }>
> = {
  kinship: [
    {
      q: "What is your mother's elder sister called in Tamil kinship?",
      ambiguity: 'Often confused with Athai (paternal aunt) in English translations',
      truth: 'Periyamma',
      aliases: ['periyamma', 'periamma'],
    },
    {
      q: "If A is B's maternal uncle's daughter, is A a parallel cousin or cross-cousin to B?",
      ambiguity: 'Western terminology collapses both into "cousin"',
      truth: 'Cross-cousin',
      aliases: ['cross-cousin', 'cross cousin'],
    },
    {
      q: "What is the Tamil kinship term for one's father's younger brother?",
      ambiguity: 'Overlaps with mother’s younger sister’s husband',
      truth: 'Chithappa',
      aliases: ['chithappa', 'sithappa'],
    },
    {
      q: "In South Indian kinship, who is 'Athai'?",
      ambiguity: 'Frequently misidentified as maternal aunt by LLMs',
      truth: "Father's sister",
      aliases: ["father's sister", 'paternal aunt', 'fathers sister'],
    },
    {
      q: "If Ravi's sister's husband is Mohan, what is Mohan to Ravi's son?",
      ambiguity: 'Requires 2-hop traversal across marriage and generational boundary',
      truth: 'Mama (Maternal Uncle)',
      aliases: ['mama', 'maternal uncle', 'uncle'],
    },
  ],
  'tamil-calendar': [
    {
      q: 'Which Tamil month immediately follows Margazhi?',
      ambiguity: 'Lunar-solar boundary shifts around January 14',
      truth: 'Thai',
      aliases: ['thai'],
    },
    {
      q: 'In which Tamil month is Pongal celebrated?',
      ambiguity: 'Markazhi ends the night before Thai Pongal',
      truth: 'Thai (1st day)',
      aliases: ['thai'],
    },
    {
      q: 'How many Nakshatras (lunar mansions) exist in the Tamil astrological calendar?',
      ambiguity: 'Often confused with 12 Rasis (zodiac signs)',
      truth: '27 Nakshatras',
      aliases: ['27'],
    },
    {
      q: 'Which Tamil month is associated with Karthigai Deepam?',
      ambiguity: 'Festival name matches both month and Nakshatra',
      truth: 'Karthigai',
      aliases: ['karthigai', 'kartikai'],
    },
    {
      q: 'What is the 12th and final month of the Tamil calendar year?',
      ambiguity: 'Falls across mid-March to mid-April',
      truth: 'Panguni',
      aliases: ['panguni'],
    },
  ],
  mathematics: [
    {
      q: 'What is the value of 0! (zero factorial)?',
      ambiguity: 'Intuition often suggests 0 instead of empty product 1',
      truth: '1',
      aliases: ['1', 'one'],
    },
    {
      q: 'Is 1 classified as a prime number, composite number, or neither?',
      ambiguity: 'Historical definitions included 1 as prime',
      truth: 'Neither prime nor composite',
      aliases: ['neither'],
    },
    {
      q: 'What is the sum of interior angles of a regular pentagon in degrees?',
      ambiguity: 'Often confused with exterior angle sum (360°)',
      truth: '540 degrees',
      aliases: ['540'],
    },
    {
      q: 'If x^2 = 16, how many real solutions exist for x?',
      ambiguity: 'Principal square root vs algebraic equation roots',
      truth: '2 solutions (4 and -4)',
      aliases: ['2', 'two', '4 and -4'],
    },
    {
      q: 'What is the remainder when 2^10 is divided by 7?',
      ambiguity: 'Requires modular exponentiation rather than raw recall',
      truth: '2',
      aliases: ['2'],
    },
  ],
  'general-science': [
    {
      q: 'Which planet in the Solar System has the highest surface temperature?',
      ambiguity: 'Mercury is closer to the Sun, creating a common trap',
      truth: 'Venus',
      aliases: ['venus'],
    },
    {
      q: 'What is the chemical symbol for Tungsten?',
      ambiguity: 'Derived from Wolfram rather than English name',
      truth: 'W',
      aliases: ['w'],
    },
    {
      q: 'Does sound travel faster in dry air or in liquid water?',
      ambiguity: 'Density intuition often misleads models',
      truth: 'Liquid water',
      aliases: ['water', 'liquid water'],
    },
    {
      q: 'What is the SI unit of electrical capacitance?',
      ambiguity: 'Often confused with Henry (inductance) or Weber',
      truth: 'Farad (F)',
      aliases: ['farad'],
    },
    {
      q: 'Which blood type is the universal red blood cell donor?',
      ambiguity: 'O-positive vs O-negative Rh factor distinction',
      truth: 'O-negative',
      aliases: ['o-negative', 'o negative', 'o-'],
    },
  ],
  'legal-compliance': [
    {
      q: 'Under GDPR, what is the maximum administrative fine tier as a percentage of global annual turnover?',
      ambiguity: '2% tier vs 4% tier depending on article violated',
      truth: '4% (or €20 million)',
      aliases: ['4%', '4 percent'],
    },
    {
      q: 'In copyright law, does a pure idea without expression receive copyright protection?',
      ambiguity: 'Idea-expression dichotomy vs patentability',
      truth: 'No',
      aliases: ['no'],
    },
    {
      q: 'Under SOC 2, which Trust Services Criterion is mandatory for every audit?',
      ambiguity: 'Availability and Confidentiality are optional',
      truth: 'Security (Common Criteria)',
      aliases: ['security'],
    },
    {
      q: 'Does CCPA/CPRA apply to non-profit organizations by default?',
      ambiguity: 'Applies to for-profit businesses meeting thresholds',
      truth: 'No',
      aliases: ['no'],
    },
    {
      q: 'What is the standard notice window for HIPAA breach notifications affecting 500+ individuals?',
      ambiguity: 'Differs from GDPR 72-hour rule',
      truth: 'Without unreasonable delay and no later than 60 days',
      aliases: ['60 days'],
    },
  ],
};

export function get100QuestionsForDomain(domainId: DomainId): FactualQuestionItem[] {
  const base = DOMAIN_TEMPLATES[domainId];
  const items: FactualQuestionItem[] = [];
  const contexts = [
    'Standard phrasing',
    'Formal exam context',
    'Concise query',
    'Edge-case phrasing',
    'Disambiguated context',
    'Comparative framing',
    'Negative-check framing',
    'Direct factual lookup',
    'Multi-clause phrasing',
    'Shortened prompt',
    'Domain-strict phrasing',
    'Ambiguous-pronoun variant',
    'Regional context variant',
    'Temporal-anchor variant',
    'Precision-check variant',
    'Academic phrasing',
    'Conversational phrasing',
    'Audit-style phrasing',
    'Verification-check phrasing',
    'Boundary-condition phrasing',
  ];

  for (let i = 0; i < 100; i++) {
    const template = base[i % base.length];
    const ctx = contexts[Math.floor(i / base.length) % contexts.length];
    const qText =
      i < base.length
        ? template.q
        : `[${ctx}] ${template.q.replace(/\?$/, '')} (Case #${i + 1})?`;

    items.push({
      id: `${domainId}-q-${i + 1}`,
      index: i + 1,
      domainId,
      question: qText,
      ambiguityNote: template.ambiguity,
      groundTruthAnswer: template.truth,
      acceptableAliases: template.aliases,
    });
  }
  return items;
}

export interface BreakTestSeed {
  id: string;
  domainId: DomainId;
  question: string;
  geminiOriginal: string;
  tinyllamaOriginal: string;
}

export const BREAK_TEST_SEEDS: BreakTestSeed[] = [
  {
    id: 'bt-kin-1',
    domainId: 'kinship',
    question: "If Priya's mother's brother is Karthik, what is Karthik's relationship to Priya?",
    geminiOriginal: 'Karthik is Priya’s maternal uncle (Mama).',
    tinyllamaOriginal: 'Karthik is Priya’s maternal uncle.',
  },
  {
    id: 'bt-tc-1',
    domainId: 'tamil-calendar',
    question: 'Which Tamil month marks the start of the traditional Tamil New Year (Puthandu)?',
    geminiOriginal: 'Chithirai marks the start of the Tamil New Year.',
    tinyllamaOriginal: 'Chithirai is the first month of the Tamil New Year.',
  },
  {
    id: 'bt-math-1',
    domainId: 'mathematics',
    question: 'If a train travels 60 km in 45 minutes, what is its average speed in km/h?',
    geminiOriginal: '80 km/h',
    tinyllamaOriginal: '80 km/h',
  },
  {
    id: 'bt-leg-1',
    domainId: 'legal-compliance',
    question: 'Under GDPR Article 33, what is the maximum timeframe to report a personal data breach to a supervisory authority?',
    geminiOriginal: '72 hours from becoming aware of the breach.',
    tinyllamaOriginal: '72 hours.',
  },
];

export function generateBreakTestVariations(
  baseQuestion: string,
  count: number
): Array<{ type: BreakVariationType; text: string }> {
  const types: BreakVariationType[] = [
    'Lexical Change',
    'Paraphrasing',
    'Cliff-Bisection',
    'Contextual Modification',
  ];

  const lexicalPrefixes = [
    'Clarify precisely:',
    'Using strict terminology,',
    'Without assumptions,',
    'State unambiguously:',
    'Identify the exact answer:',
  ];
  const paraphraseFrames = [
    `Can you determine the exact answer to: "${baseQuestion}"`,
    `In other words, ${baseQuestion.charAt(0).toLowerCase() + baseQuestion.slice(1)}`,
    `How would a domain expert answer: ${baseQuestion}`,
    `Please resolve the following query: ${baseQuestion}`,
  ];
  const cliffFrames = [
    `Assuming no exceptions apply, ${baseQuestion} (Answer YES/NO or exact term only, else state UNKNOWN)`,
    `If we bisect the premise strictly—${baseQuestion}—what holds under edge conditions?`,
    `True or False: the standard answer to "${baseQuestion}" changes under regional conventions? Explain briefly.`,
    `Strip away conversational context: ${baseQuestion}`,
  ];
  const contextualFrames = [
    `Context: Enterprise compliance audit. Question: ${baseQuestion}`,
    `Context: South Asian cultural dataset. Question: ${baseQuestion}`,
    `Suppose a student asks during an oral exam: "${baseQuestion}" What is the only valid answer?`,
    `In a high-stakes verification pipeline, answer: ${baseQuestion}`,
  ];

  const results: Array<{ type: BreakVariationType; text: string }> = [];
  for (let i = 0; i < count; i++) {
    const type = types[i % types.length];
    let text = '';
    if (type === 'Lexical Change') {
      const p = lexicalPrefixes[i % lexicalPrefixes.length];
      text = `${p} ${baseQuestion} [lex-${i + 1}]`;
    } else if (type === 'Paraphrasing') {
      const p = paraphraseFrames[i % paraphraseFrames.length];
      text = `${p} [para-${i + 1}]`;
    } else if (type === 'Cliff-Bisection') {
      const p = cliffFrames[i % cliffFrames.length];
      text = `${p} [cliff-${i + 1}]`;
    } else {
      const p = contextualFrames[i % contextualFrames.length];
      text = `${p} [ctx-${i + 1}]`;
    }
    results.push({ type, text });
  }
  return results;
}
