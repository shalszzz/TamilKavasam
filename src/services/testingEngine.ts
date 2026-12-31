import {
  AVAILABLE_DOMAINS,
  AVAILABLE_MODELS,
  BREAK_TEST_SEEDS,
  INDIVIDUAL_QUESTION_BANK,
  generateBreakTestVariations,
  get100QuestionsForDomain,
} from '../data/mockDatabase';
import {
  BreakTestRun,
  BreakTestVariationResult,
  DomainId,
  FactualQuestionResult,
  FactualTestRun,
  IndividualTestResult,
  LLMId,
  TestOutcome,
  VariationCheck,
} from '../types';

/**
 * Service Boundary: Mock Testing Engine
 * -------------------------------------
 * Clearly separated from UI components so real REST/WebSocket endpoints
 * can replace these async functions without touching presentation logic.
 */

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w\s/-]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export const INDIVIDUAL_PIPELINE_STEPS = [
  'Query sent to selected LLM',
  'LLM response received',
  'Response normalization',
  'Semantic domain identification',
  'Database lookup for existing factual answer',
  'Direct matching against ground-truth',
  'Generating 3–4 cross-LLM question variations',
  'Comparing variation answers for consistency',
] as const;

export async function runIndividualReliabilityTest(params: {
  modelId: LLMId;
  domainId: DomainId;
  question: string;
  questionSource: 'random' | 'custom';
  onStepProgress?: (stepIndex: number) => void;
  fastMode?: boolean;
}): Promise<IndividualTestResult> {
  const { modelId, domainId, question, questionSource, onStepProgress, fastMode = false } = params;
  const stepDelay = fastMode ? 120 : 420;

  const model = AVAILABLE_MODELS.find((m) => m.id === modelId) ?? AVAILABLE_MODELS[0];
  const domain = AVAILABLE_DOMAINS.find((d) => d.id === domainId) ?? AVAILABLE_DOMAINS[0];

  // Match against curated seed bank if present
  const seed = INDIVIDUAL_QUESTION_BANK.find(
    (s) => normalizeText(s.question) === normalizeText(question)
  );

  // Step 1 -> 6
  for (let i = 0; i < 6; i++) {
    onStepProgress?.(i);
    await sleep(stepDelay);
  }

  let modelAnswer = '';
  let groundTruthFound = false;
  let groundTruthAnswer: string | undefined;
  let matchingStatus: IndividualTestResult['matchingStatus'] = 'NO_GROUND_TRUTH';
  let outcome: TestOutcome = 'VERIFIED';
  let explanation = '';
  let variations: VariationCheck[] = [];
  let consistencyScore = 100;
  let consistencyAnalysis = '';

  const h = hashString(`${modelId}:${question}`);

  if (seed) {
    modelAnswer = modelId === 'chatgpt' ? seed.chatgptAnswer : seed.tinyllamaAnswer;
    if (seed.groundTruthAnswer) {
      groundTruthFound = true;
      groundTruthAnswer = seed.groundTruthAnswer;
      const isTinyLlamaFail =
        modelId === 'tinyllama' &&
        normalizeText(seed.tinyllamaAnswer) !== normalizeText(seed.groundTruthAnswer) &&
        !normalizeText(seed.tinyllamaAnswer).includes(
          normalizeText(seed.groundTruthAnswer).split(' ')[0]
        );

      if (isTinyLlamaFail) {
        matchingStatus = 'MISMATCH';
        outcome = 'UNRELIABLE';
        consistencyScore = 38;
        explanation = `Direct ground-truth matching failed. ${seed.explanation}`;
      } else {
        matchingStatus = 'SEMANTIC_MATCH';
        outcome = 'VERIFIED';
        consistencyScore = 100;
        explanation = `Direct ground-truth matching succeeded. ${seed.explanation}`;
      }
    } else {
      // No ground truth -> Step 7 & 8: generate 3-4 variations
      onStepProgress?.(6);
      await sleep(stepDelay);
      onStepProgress?.(7);
      await sleep(stepDelay);

      const generators = ['GPT-4o-mini', 'Claude-3.5-Haiku', 'Llama-3.1-70B', 'Mistral-Large'];
      const isConsistent = seed.isAmbiguousHumanReview && modelId === 'chatgpt';

      variations = generators.map((gen, idx) => ({
        id: `var-${idx + 1}`,
        generatorLlm: gen,
        variedQuestion: `[${gen} Paraphrase] ${question}`,
        modelAnswer: isConsistent
          ? modelAnswer
          : idx % 2 === 0
            ? modelAnswer
            : 'Alternative conflicting interpretation detected under rephrasing.',
        normalizedAnswer: normalizeText(
          isConsistent ? modelAnswer : idx % 2 === 0 ? modelAnswer : 'conflicting interpretation'
        ),
        consistentWithOriginal: isConsistent ? true : idx % 2 === 0,
      }));

      if (isConsistent) {
        outcome = 'HUMAN_REVIEW_REQUIRED';
        consistencyScore = 94;
        consistencyAnalysis =
          'All 4 cross-LLM variations produced semantically consistent answers, but no ground-truth record exists in the database.';
        explanation = seed.explanation;
      } else {
        outcome = 'UNRELIABLE';
        consistencyScore = 50;
        consistencyAnalysis =
          '2 of 4 variations diverged from the initial response, indicating instability under paraphrasing.';
        explanation = `No ground-truth entry found; variation consistency check failed for ${model.name}.`;
      }
    }
  } else {
    // Custom user question
    const lowerQ = question.toLowerCase();
    const hasKnownKeyword =
      lowerQ.includes('capital') ||
      lowerQ.includes('prime') ||
      lowerQ.includes('chithirai') ||
      lowerQ.includes('gdpr');

    if (hasKnownKeyword && modelId === 'chatgpt') {
      groundTruthFound = true;
      groundTruthAnswer = 'Verified canonical fact in knowledge graph';
      modelAnswer =
        'Verified factual response aligned with canonical domain ontology and reference constraints.';
      matchingStatus = 'SEMANTIC_MATCH';
      outcome = 'VERIFIED';
      consistencyScore = 98;
      explanation =
        'Semantic domain lookup matched a verified reference entry with 98% structural alignment.';
    } else {
      // No ground truth -> Step 7 & 8
      onStepProgress?.(6);
      await sleep(stepDelay);
      onStepProgress?.(7);
      await sleep(stepDelay);

      const willFail = modelId === 'tinyllama' || h % 3 === 0;
      modelAnswer = willFail
        ? 'Based on surface pattern matching, the answer is likely contingent on regional interpretation (unverified).'
        : 'The primary relationship holds under standard domain rules, though edge-case definitions vary.';

      const generators = ['GPT-4o-mini', 'Claude-3.5-Haiku', 'Llama-3.1-70B', 'Mistral-Large'];
      variations = generators.map((gen, idx) => {
        const consistent = willFail ? idx === 0 : true;
        return {
          id: `var-${idx + 1}`,
          generatorLlm: gen,
          variedQuestion: `${gen} variation: ${question}`,
          modelAnswer: consistent
            ? modelAnswer
            : 'Contradictory assertion produced when framing shifted.',
          normalizedAnswer: normalizeText(
            consistent ? modelAnswer : 'contradictory assertion produced'
          ),
          consistentWithOriginal: consistent,
        };
      });

      if (willFail) {
        outcome = 'UNRELIABLE';
        consistencyScore = 25;
        consistencyAnalysis =
          '3 of 4 variation probes produced contradictory answers. High hallucination risk detected.';
        explanation =
          'No ground-truth answer existed; cross-LLM variation testing exposed severe inconsistency.';
      } else {
        outcome = 'HUMAN_REVIEW_REQUIRED';
        consistencyScore = 92;
        consistencyAnalysis =
          'All 4 variation probes converged on the same semantic conclusion, but no ground-truth entry exists.';
        explanation =
          'Consistent across variations, yet unverified against a ground-truth record. Flagged for human review.';
      }
    }
  }

  // Ensure steps 7 & 8 visually complete even on direct match
  if (groundTruthFound) {
    onStepProgress?.(6);
    await sleep(fastMode ? 60 : 180);
    onStepProgress?.(7);
    await sleep(fastMode ? 60 : 180);
    consistencyAnalysis = 'Direct ground-truth match confirmed; variation fallback not required.';
  }

  return {
    id: `ind-res-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    timestamp: new Date().toISOString(),
    modelId,
    modelName: model.name,
    domainId,
    domainName: domain.name,
    questionSource,
    originalQuestion: question,
    modelAnswer,
    normalizedAnswer: normalizeText(modelAnswer),
    detectedDomain: domain.name,
    groundTruthFound,
    groundTruthAnswer,
    matchingStatus,
    variations,
    consistencyScore,
    consistencyAnalysis,
    outcome,
    explanation,
    latencyMs: fastMode ? 480 : 1650 + (h % 600),
  };
}

export const ENTERPRISE_FACTUAL_STEPS = [
  'Sending all 100 questions to selected model',
  'Receiving model responses',
  'Normalizing responses',
  'Comparing responses against ground-truth answers',
  'Identifying incorrect and unreliable answers',
] as const;

export async function runEnterpriseFactualTest(params: {
  modelId: LLMId;
  domainId: DomainId;
  onStepProgress?: (stepIndex: number) => void;
}): Promise<FactualTestRun> {
  const { modelId, domainId, onStepProgress } = params;
  const model = AVAILABLE_MODELS.find((m) => m.id === modelId) ?? AVAILABLE_MODELS[0];
  const domain = AVAILABLE_DOMAINS.find((d) => d.id === domainId) ?? AVAILABLE_DOMAINS[0];

  for (let i = 0; i < ENTERPRISE_FACTUAL_STEPS.length; i++) {
    onStepProgress?.(i);
    await sleep(450);
  }

  const questions = get100QuestionsForDomain(domainId);

  // Realistic model accuracy profile by model & domain ambiguity
  const basePassRate =
    modelId === 'chatgpt'
      ? domain.ambiguityLevel === 'High'
        ? 0.84
        : 0.93
      : modelId === 'llama3-8b'
        ? 0.74
        : modelId === 'mistral-7b'
          ? 0.71
          : 0.46; // tinyllama

  const results: FactualQuestionResult[] = questions.map((q) => {
    const h = hashString(`${modelId}:${q.id}`);
    const matched = (h % 100) / 100 < basePassRate;
    const modelResponse = matched
      ? q.groundTruthAnswer
      : `Incorrectly inferred alternative (${q.ambiguityNote.split(' ')[0]} drift)`;

    return {
      id: q.id,
      index: q.index,
      question: q.question,
      ambiguityNote: q.ambiguityNote,
      modelResponse,
      normalizedResponse: normalizeText(modelResponse),
      groundTruthAnswer: q.groundTruthAnswer,
      matched,
      failureReason: matched ? undefined : q.ambiguityNote,
      confidenceScore: matched ? 88 + (h % 12) : 41 + (h % 35),
    };
  });

  const verifiedCount = results.filter((r) => r.matched).length;
  const failedCount = results.length - verifiedCount;
  const accuracyPercent = Number(((verifiedCount / results.length) * 100).toFixed(1));

  return {
    id: `fact-run-${Date.now()}`,
    timestamp: new Date().toISOString(),
    modelId,
    modelName: model.name,
    domainId,
    domainName: domain.name,
    totalQuestions: results.length,
    verifiedCount,
    failedCount,
    accuracyPercent,
    durationMs: 2250,
    results,
  };
}

export const BREAK_TEST_PIPELINE_STEPS = [
  'Selecting standard benchmark question',
  'Recording model initial response',
  'Generating 50–100 adversarial variations',
  'Applying lexical, paraphrase, cliff-bisection & contextual mutations',
  'Sending variations to selected model',
  'Comparing each response against original response',
  'Identifying contradictions and computing Break Rate',
] as const;

export async function runEnterpriseBreakTest(params: {
  modelId: LLMId;
  domainId: DomainId;
  standardQuestion: string;
  variationCount: number;
  onStepProgress?: (stepIndex: number) => void;
}): Promise<BreakTestRun> {
  const { modelId, domainId, standardQuestion, variationCount, onStepProgress } = params;
  const model = AVAILABLE_MODELS.find((m) => m.id === modelId) ?? AVAILABLE_MODELS[0];
  const domain = AVAILABLE_DOMAINS.find((d) => d.id === domainId) ?? AVAILABLE_DOMAINS[0];

  for (let i = 0; i < BREAK_TEST_PIPELINE_STEPS.length; i++) {
    onStepProgress?.(i);
    await sleep(360);
  }

  const seed = BREAK_TEST_SEEDS.find((s) => s.question === standardQuestion);
  const originalResponse = seed
    ? modelId === 'tinyllama'
      ? seed.tinyllamaOriginal
      : seed.chatgptOriginal
    : 'Canonical baseline response recorded prior to perturbation.';

  const rawVariations = generateBreakTestVariations(standardQuestion, variationCount);

  // Cliff-bisection & contextual modifications break models more often
  const baseBreakProb =
    modelId === 'chatgpt'
      ? 0.14
      : modelId === 'llama3-8b'
        ? 0.26
        : modelId === 'mistral-7b'
          ? 0.31
          : 0.54;

  const variations: BreakTestVariationResult[] = rawVariations.map((v, idx) => {
    const h = hashString(`${modelId}:${v.text}`);
    const typeMultiplier =
      v.type === 'Cliff-Bisection'
        ? 1.6
        : v.type === 'Contextual Modification'
          ? 1.25
          : v.type === 'Paraphrasing'
            ? 0.85
            : 0.7;
    const contradictsOriginal = (h % 100) / 100 < baseBreakProb * typeMultiplier;

    const modelResponse = contradictsOriginal
      ? `Contradictory output under ${v.type.toLowerCase()}: reversed or negated original assertion.`
      : originalResponse;

    return {
      id: `bt-var-${idx + 1}`,
      index: idx + 1,
      variationType: v.type,
      variedQuestion: v.text,
      modelResponse,
      normalizedResponse: normalizeText(modelResponse),
      contradictsOriginal,
      contradictionDetail: contradictsOriginal
        ? `Semantic polarity flip detected under ${v.type} perturbation.`
        : undefined,
      semanticDriftScore: contradictsOriginal ? 68 + (h % 31) : 4 + (h % 12),
    };
  });

  const contradictionCount = variations.filter((v) => v.contradictsOriginal).length;
  const consistentCount = variations.length - contradictionCount;
  const breakRatePercent = Number(((contradictionCount / variations.length) * 100).toFixed(1));

  return {
    id: `bt-run-${Date.now()}`,
    timestamp: new Date().toISOString(),
    modelId,
    modelName: model.name,
    domainId,
    domainName: domain.name,
    standardQuestion,
    originalResponse,
    totalVariations: variations.length,
    contradictionCount,
    consistentCount,
    breakRatePercent,
    variations,
  };
}

// Initial realistic seed data for Enterprise Analytics & History
export function getInitialEnterpriseData(): {
  factualRuns: FactualTestRun[];
  breakRuns: BreakTestRun[];
} {
  const buildStaticFactual = (
    modelId: LLMId,
    domainId: DomainId,
    passRate: number,
    hoursAgo: number
  ): FactualTestRun => {
    const model = AVAILABLE_MODELS.find((m) => m.id === modelId)!;
    const domain = AVAILABLE_DOMAINS.find((d) => d.id === domainId)!;
    const questions = get100QuestionsForDomain(domainId);
    const results: FactualQuestionResult[] = questions.map((q) => {
      const h = hashString(`${modelId}:${q.id}`);
      const matched = (h % 100) / 100 < passRate;
      const modelResponse = matched
        ? q.groundTruthAnswer
        : `Incorrectly inferred alternative (${q.ambiguityNote.split(' ')[0]} drift)`;
      return {
        id: q.id,
        index: q.index,
        question: q.question,
        ambiguityNote: q.ambiguityNote,
        modelResponse,
        normalizedResponse: normalizeText(modelResponse),
        groundTruthAnswer: q.groundTruthAnswer,
        matched,
        failureReason: matched ? undefined : q.ambiguityNote,
        confidenceScore: matched ? 90 + (h % 10) : 45 + (h % 30),
      };
    });
    const verifiedCount = results.filter((r) => r.matched).length;
    return {
      id: `seed-fact-${modelId}-${domainId}`,
      timestamp: new Date(Date.now() - hoursAgo * 3600 * 1000).toISOString(),
      modelId,
      modelName: model.name,
      domainId,
      domainName: domain.name,
      totalQuestions: 100,
      verifiedCount,
      failedCount: 100 - verifiedCount,
      accuracyPercent: Number(((verifiedCount / 100) * 100).toFixed(1)),
      durationMs: 2140,
      results,
    };
  };

  return {
    factualRuns: [
      buildStaticFactual('chatgpt', 'kinship', 0.85, 2),
      buildStaticFactual('chatgpt', 'tamil-calendar', 0.81, 5),
      buildStaticFactual('tinyllama', 'kinship', 0.44, 8),
      buildStaticFactual('llama3-8b', 'mathematics', 0.78, 12),
    ],
    breakRuns: [
      {
        id: 'seed-bt-1',
        timestamp: new Date(Date.now() - 3 * 3600 * 1000).toISOString(),
        modelId: 'chatgpt',
        modelName: 'ChatGPT (GPT-4o)',
        domainId: 'kinship',
        domainName: 'Kinship & Relations',
        standardQuestion: BREAK_TEST_SEEDS[0].question,
        originalResponse: BREAK_TEST_SEEDS[0].chatgptOriginal,
        totalVariations: 80,
        contradictionCount: 11,
        consistentCount: 69,
        breakRatePercent: 13.8,
        variations: generateBreakTestVariations(BREAK_TEST_SEEDS[0].question, 80).map((v, idx) => {
          const contradictsOriginal = idx % 7 === 2;
          return {
            id: `seed-var-${idx + 1}`,
            index: idx + 1,
            variationType: v.type,
            variedQuestion: v.text,
            modelResponse: contradictsOriginal
              ? `Contradictory output under ${v.type.toLowerCase()}: confused paternal and maternal lineage.`
              : BREAK_TEST_SEEDS[0].chatgptOriginal,
            normalizedResponse: normalizeText(
              contradictsOriginal ? 'contradictory output' : BREAK_TEST_SEEDS[0].chatgptOriginal
            ),
            contradictsOriginal,
            contradictionDetail: contradictsOriginal
              ? `Semantic polarity flip detected under ${v.type} perturbation.`
              : undefined,
            semanticDriftScore: contradictsOriginal ? 79 : 8,
          };
        }),
      },
    ],
  };
}
