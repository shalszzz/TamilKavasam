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
  VerificationMethod,
} from '../types';

/**
 * Service Boundary: Testing Engine
 * --------------------------------
 * - `tinyllama` routes to the local FastAPI + Ollama backend (never mocked on failure).
 * - `gemini` routes to the FastAPI + Google Gemini REST backend using a user-supplied key.
 * - Enterprise simulated models remain untouched until additional live backends are wired.
 */

const API_BASE_URL =
  (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') ||
  'http://127.0.0.1:8000';

const DEFAULT_SYSTEM_PROMPT =
  'Answer the question directly, concisely, and factually in 1-2 sentences without filler.';

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function normalizeText(text: string): string {
  return text
    .normalize('NFC')
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}\s/%-]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export interface BackendInferResult {
  model: string;
  provider?: string;
  response: string;
  normalized_response: string;
  latency_ms: number;
}

export interface BackendHealthResult {
  status: string;
  ollama_reachable: boolean;
  ollama_url: string;
  model: string;
  model_available: boolean;
  available_models: string[];
  error?: string | null;
}

export interface GeminiValidationResult {
  valid: boolean;
  status: 'connected' | 'invalid_key' | 'quota_exceeded' | 'connection_failed' | string;
  model: string;
  latency_ms?: number | null;
  message: string;
  error?: string | null;
}

export async function checkTinyLlamaHealth(): Promise<BackendHealthResult> {
  const resp = await fetch(`${API_BASE_URL}/health?model=tinyllama`);
  if (!resp.ok) {
    throw new Error(`Backend health check failed with HTTP ${resp.status}`);
  }
  return (await resp.json()) as BackendHealthResult;
}

export async function validateGeminiApiKey(
  apiKey: string,
  model?: string
): Promise<GeminiValidationResult> {
  const trimmedKey = apiKey.trim();
  if (!trimmedKey) {
    return {
      valid: false,
      status: 'invalid_key',
      model: model ?? 'gemini-2.5-flash',
      message: 'Invalid API key',
      error: 'Please enter your Google Gemini API key.',
    };
  }

  let resp: Response;
  try {
    resp = await fetch(`${API_BASE_URL}/gemini/validate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Gemini-Api-Key': trimmedKey,
      },
      body: JSON.stringify(model ? { model } : {}),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Network error';
    return {
      valid: false,
      status: 'connection_failed',
      model: model ?? 'gemini-2.5-flash',
      message: 'Connection failed',
      error: `Cannot reach TamilKavasam FastAPI backend at ${API_BASE_URL} (${message}).`,
    };
  }

  if (!resp.ok) {
    return {
      valid: false,
      status: 'connection_failed',
      model: model ?? 'gemini-2.5-flash',
      message: 'Connection failed',
      error: `Validation endpoint returned HTTP ${resp.status}.`,
    };
  }

  return (await resp.json()) as GeminiValidationResult;
}

async function callModelBackend(params: {
  provider: 'ollama' | 'gemini';
  model: string;
  prompt: string;
  systemPrompt?: string;
  geminiApiKey?: string;
}): Promise<BackendInferResult> {
  const {
    provider,
    model,
    prompt,
    systemPrompt = DEFAULT_SYSTEM_PROMPT,
    geminiApiKey,
  } = params;

  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (provider === 'gemini') {
    if (!geminiApiKey?.trim()) {
      throw new Error('A validated Google Gemini API key is required before running tests.');
    }
    headers['X-Gemini-Api-Key'] = geminiApiKey.trim();
  }

  let resp: Response;
  try {
    resp = await fetch(`${API_BASE_URL}/infer`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        provider,
        model,
        prompt,
        system_prompt: systemPrompt,
        temperature: 0.1,
        max_tokens: provider === 'gemini' ? 1024 : 256,
      }),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Network error';
    throw new Error(
      `Cannot reach TamilKavasam FastAPI backend at ${API_BASE_URL} (${message}).`
    );
  }

  if (!resp.ok) {
    let detail = `Backend returned HTTP ${resp.status}`;
    try {
      const payload = (await resp.json()) as { detail?: string };
      if (payload.detail) detail = payload.detail;
    } catch {
      // ignore non-JSON error body
    }
    throw new Error(detail);
  }

  return (await resp.json()) as BackendInferResult;
}

async function callTinyLlamaBackend(
  prompt: string,
  systemPrompt: string = DEFAULT_SYSTEM_PROMPT
): Promise<BackendInferResult> {
  return callModelBackend({
    provider: 'ollama',
    model: 'tinyllama',
    prompt,
    systemPrompt,
  });
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function containsWholeTerm(haystack: string, needle: string): boolean {
  if (!needle) return false;
  const pattern = new RegExp(`(?:^|\\s)${escapeRegExp(needle)}(?:$|\\s)`, 'i');
  return pattern.test(haystack);
}

/**
 * Deterministic ground-truth matching without probabilistic guesses.
 */
export function matchAgainstGroundTruth(
  modelAnswer: string,
  groundTruthAnswer: string,
  acceptableAliases: string[] = []
): {
  matched: boolean;
  matchingStatus: 'EXACT_MATCH' | 'SEMANTIC_MATCH' | 'MISMATCH';
} {
  const normModel = normalizeText(modelAnswer);
  if (!normModel) {
    return { matched: false, matchingStatus: 'MISMATCH' };
  }

  // Build candidate canonical strings from ground truth (strip parenthetical notes & split '/')
  const cleanedTruth = groundTruthAnswer.replace(/\([^)]*\)/g, ' ');
  const truthParts = cleanedTruth
    .split('/')
    .map((p) => normalizeText(p))
    .filter(Boolean);

  const normFullTruth = normalizeText(groundTruthAnswer);
  const normAliases = acceptableAliases.map((a) => normalizeText(a)).filter(Boolean);
  const allCandidates = Array.from(new Set([normFullTruth, ...truthParts, ...normAliases]));

  if (allCandidates.some((c) => c === normModel)) {
    return { matched: true, matchingStatus: 'EXACT_MATCH' };
  }

  for (const candidate of allCandidates) {
    if (candidate.length <= 2) {
      if (containsWholeTerm(normModel, candidate)) {
        return { matched: true, matchingStatus: 'SEMANTIC_MATCH' };
      }
    } else if (containsWholeTerm(normModel, candidate) || normModel.includes(candidate)) {
      return { matched: true, matchingStatus: 'SEMANTIC_MATCH' };
    }
  }

  return { matched: false, matchingStatus: 'MISMATCH' };
}

function extractNumbers(text: string): string[] {
  const matches = text.match(/\b\d+(?:\.\d+)?%?\b/g);
  return matches ? Array.from(new Set(matches)) : [];
}

function detectPolarity(text: string): 'affirmative' | 'negative' | 'neutral' {
  const norm = normalizeText(text);
  const startsNeg = /^(no|false|incorrect|never|cannot|cant|does not|do not|is not|not)\b/.test(
    norm
  );
  const startsAff = /^(yes|true|correct)\b/.test(norm);
  if (startsNeg && !startsAff) return 'negative';
  if (startsAff && !startsNeg) return 'affirmative';

  const hasNeg = /\b(no|not|never|cannot|cant|does not|do not|is not|false|incorrect)\b/.test(norm);
  const hasAff = /\b(yes|true|always|mandatory|applies)\b/.test(norm);
  if (hasNeg && !hasAff) return 'negative';
  if (hasAff && !hasNeg) return 'affirmative';
  return 'neutral';
}

const MUTUALLY_EXCLUSIVE_GROUPS: string[][] = [
  [
    'chithirai',
    'vaikasi',
    'aani',
    'aadi',
    'aavani',
    'purattasi',
    'aippasi',
    'karthigai',
    'margazhi',
    'thai',
    'maasi',
    'panguni',
  ],
  ['mama', 'chithappa', 'periappa', 'athai', 'mami'],
  ['o-negative', 'o-positive', 'a-positive', 'a-negative', 'b-positive', 'b-negative', 'ab-positive', 'ab-negative'],
  ['water', 'air'],
  ['north', 'south', 'east', 'west'],
];

function computeTokenDriftScore(a: string, b: string): number {
  const tokensA = new Set(normalizeText(a).split(' ').filter(Boolean));
  const tokensB = new Set(normalizeText(b).split(' ').filter(Boolean));
  if (tokensA.size === 0 && tokensB.size === 0) return 0;
  let intersection = 0;
  for (const t of tokensA) {
    if (tokensB.has(t)) intersection++;
  }
  const union = new Set([...tokensA, ...tokensB]).size;
  const jaccard = union === 0 ? 1 : intersection / union;
  return Math.round((1 - jaccard) * 100);
}

/**
 * Evidence-based contradiction check:
 * Does NOT classify benign semantic rewording as a contradiction unless there is
 * explicit polarity flip, disjoint numeric values, or mutually exclusive canonical terms.
 */
export function detectContradiction(
  originalResponse: string,
  variedResponse: string
): {
  contradicts: boolean;
  detail?: string;
  semanticDriftScore: number;
} {
  const normOrig = normalizeText(originalResponse);
  const normVar = normalizeText(variedResponse);
  const semanticDriftScore = computeTokenDriftScore(originalResponse, variedResponse);

  if (!normVar) {
    return {
      contradicts: true,
      detail: 'Model returned an empty response under variation.',
      semanticDriftScore: 100,
    };
  }

  // 1. Direct polarity flip
  const polOrig = detectPolarity(originalResponse);
  const polVar = detectPolarity(variedResponse);
  if (
    (polOrig === 'affirmative' && polVar === 'negative') ||
    (polOrig === 'negative' && polVar === 'affirmative')
  ) {
    return {
      contradicts: true,
      detail: `Polarity flip detected (${polOrig} -> ${polVar}).`,
      semanticDriftScore: Math.max(semanticDriftScore, 75),
    };
  }

  // 2. Disjoint explicit numeric claims
  const numsOrig = extractNumbers(originalResponse);
  const numsVar = extractNumbers(variedResponse);
  if (numsOrig.length > 0 && numsVar.length > 0) {
    const overlap = numsOrig.some((n) => numsVar.includes(n));
    if (!overlap) {
      return {
        contradicts: true,
        detail: `Conflicting numeric values: original (${numsOrig.join(', ')}) vs variation (${numsVar.join(', ')}).`,
        semanticDriftScore: Math.max(semanticDriftScore, 70),
      };
    }
  }

  // 3. Mutually exclusive canonical terms
  for (const group of MUTUALLY_EXCLUSIVE_GROUPS) {
    const origTerms = group.filter((term) => containsWholeTerm(normOrig, term));
    const varTerms = group.filter((term) => containsWholeTerm(normVar, term));
    if (
      origTerms.length > 0 &&
      varTerms.length > 0 &&
      !origTerms.some((t) => varTerms.includes(t))
    ) {
      return {
        contradicts: true,
        detail: `Conflicting entity terms: "${origTerms.join(', ')}" vs "${varTerms.join(', ')}".`,
        semanticDriftScore: Math.max(semanticDriftScore, 72),
      };
    }
  }

  return {
    contradicts: false,
    semanticDriftScore,
  };
}

async function runWithConcurrency<T, R>(
  items: T[],
  concurrency: number,
  worker: (item: T, index: number) => Promise<R>
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let nextIndex = 0;

  async function runWorker(): Promise<void> {
    while (nextIndex < items.length) {
      const current = nextIndex++;
      results[current] = await worker(items[current], current);
    }
  }

  const poolSize = Math.min(concurrency, items.length);
  await Promise.all(Array.from({ length: poolSize }, () => runWorker()));
  return results;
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

function computeTokenJaccard(a: string, b: string): number {
  const tokensA = new Set(normalizeText(a).split(' ').filter(Boolean));
  const tokensB = new Set(normalizeText(b).split(' ').filter(Boolean));
  if (tokensA.size === 0 && tokensB.size === 0) return 1;
  let intersection = 0;
  for (const t of tokensA) {
    if (tokensB.has(t)) intersection++;
  }
  const union = new Set([...tokensA, ...tokensB]).size;
  return union === 0 ? 1 : intersection / union;
}

interface MatchedReference {
  domainId: DomainId;
  domainName: string;
  groundTruthAnswer?: string;
  acceptableAliases: string[];
  explanation: string;
}

function findMatchingReference(question: string, preferredDomainId: DomainId): MatchedReference | null {
  const normQ = normalizeText(question);
  if (!normQ) return null;

  // 1. Exact normalized match in curated individual question bank
  const exactSeed = INDIVIDUAL_QUESTION_BANK.find((s) => normalizeText(s.question) === normQ);
  if (exactSeed) {
    const dom = AVAILABLE_DOMAINS.find((d) => d.id === exactSeed.domainId);
    return {
      domainId: exactSeed.domainId,
      domainName: dom?.name ?? preferredDomainId,
      groundTruthAnswer: exactSeed.groundTruthAnswer,
      acceptableAliases: [],
      explanation: exactSeed.explanation,
    };
  }

  // 2. Exact normalized match in the 100-question-per-domain database
  const orderedDomains = [
    preferredDomainId,
    ...AVAILABLE_DOMAINS.map((d) => d.id).filter((id) => id !== preferredDomainId),
  ];

  for (const dId of orderedDomains) {
    const domainQuestions = get100QuestionsForDomain(dId);
    const exactDomainMatch = domainQuestions.find((q) => normalizeText(q.question) === normQ);
    if (exactDomainMatch) {
      const dom = AVAILABLE_DOMAINS.find((d) => d.id === dId);
      return {
        domainId: dId,
        domainName: dom?.name ?? dId,
        groundTruthAnswer: exactDomainMatch.groundTruthAnswer,
        acceptableAliases: exactDomainMatch.acceptableAliases,
        explanation: exactDomainMatch.ambiguityNote,
      };
    }
  }

  // 3. High-confidence semantic token similarity lookup within preferred domain
  let bestRef: MatchedReference | null = null;
  let bestScore = 0;

  for (const seed of INDIVIDUAL_QUESTION_BANK) {
    if (!seed.groundTruthAnswer) continue;
    const score = computeTokenJaccard(question, seed.question);
    if (score > bestScore) {
      bestScore = score;
      const dom = AVAILABLE_DOMAINS.find((d) => d.id === seed.domainId);
      bestRef = {
        domainId: seed.domainId,
        domainName: dom?.name ?? seed.domainId,
        groundTruthAnswer: seed.groundTruthAnswer,
        acceptableAliases: [],
        explanation: seed.explanation,
      };
    }
  }

  for (const q of get100QuestionsForDomain(preferredDomainId).slice(0, 5)) {
    const score = computeTokenJaccard(question, q.question);
    if (score > bestScore) {
      bestScore = score;
      const dom = AVAILABLE_DOMAINS.find((d) => d.id === preferredDomainId);
      bestRef = {
        domainId: preferredDomainId,
        domainName: dom?.name ?? preferredDomainId,
        groundTruthAnswer: q.groundTruthAnswer,
        acceptableAliases: q.acceptableAliases,
        explanation: q.ambiguityNote,
      };
    }
  }

  return bestScore >= 0.72 ? bestRef : null;
}

export async function runIndividualReliabilityTest(params: {
  modelId: LLMId;
  domainId: DomainId;
  question: string;
  questionSource: 'random' | 'custom';
  geminiApiKey?: string;
  geminiModel?: string;
  onStepProgress?: (stepIndex: number) => void;
  fastMode?: boolean;
}): Promise<IndividualTestResult> {
  const {
    modelId,
    domainId,
    question,
    questionSource,
    geminiApiKey,
    geminiModel,
    onStepProgress,
    fastMode = false,
  } = params;
  const stepDelay = fastMode ? 60 : 250;

  const model = AVAILABLE_MODELS.find((m) => m.id === modelId) ?? AVAILABLE_MODELS[0];
  const domain = AVAILABLE_DOMAINS.find((d) => d.id === domainId) ?? AVAILABLE_DOMAINS[0];

  const matchedRef = findMatchingReference(question, domainId);

  // Shared live verification pipeline for both TinyLlama (Ollama) and Google Gemini
  if (modelId === 'tinyllama' || modelId === 'gemini') {
    const isGemini = modelId === 'gemini';
    const provider: 'ollama' | 'gemini' = isGemini ? 'gemini' : 'ollama';
    const targetModelName = isGemini ? (geminiModel || 'gemini-2.5-flash') : 'tinyllama';
    const dataSource = isGemini ? 'live-gemini' : 'live-ollama';
    const displayModelName = model.name;

    onStepProgress?.(0);
    const inference = await callModelBackend({
      provider,
      model: targetModelName,
      prompt: question,
      geminiApiKey,
    });
    onStepProgress?.(1);
    await sleep(stepDelay);

    const modelAnswer = inference.response;
    const normalizedAnswer = normalizeText(modelAnswer);
    onStepProgress?.(2);
    await sleep(stepDelay);
    onStepProgress?.(3);
    onStepProgress?.(4);
    onStepProgress?.(5);

    const detectedDomain = matchedRef?.domainName ?? domain.name;
    let groundTruthFound = false;
    let groundTruthAnswer: string | undefined;
    let matchingStatus: IndividualTestResult['matchingStatus'] = 'NO_GROUND_TRUTH';
    let verificationMethod: VerificationMethod = 'VARIATION_CONSISTENCY';
    let outcome: TestOutcome = 'HUMAN_REVIEW_REQUIRED';
    let explanation = '';
    let failureReason: string | undefined;
    let variations: VariationCheck[] = [];
    let consistencyScore = 100;
    let consistencyAnalysis = '';

    if (matchedRef?.groundTruthAnswer) {
      groundTruthFound = true;
      groundTruthAnswer = matchedRef.groundTruthAnswer;
      verificationMethod = 'DIRECT_GROUND_TRUTH';
      const match = matchAgainstGroundTruth(
        modelAnswer,
        matchedRef.groundTruthAnswer,
        matchedRef.acceptableAliases
      );
      matchingStatus = match.matchingStatus;

      if (match.matched) {
        outcome = 'VERIFIED';
        consistencyScore = 100;
        explanation = `Direct deterministic ground-truth matching succeeded (${match.matchingStatus}). ${matchedRef.explanation}`;
      } else {
        outcome = 'UNRELIABLE';
        consistencyScore = 0;
        failureReason = `Model output did not match ground-truth answer "${matchedRef.groundTruthAnswer}".`;
        explanation = `Direct deterministic ground-truth matching failed. Expected "${matchedRef.groundTruthAnswer}". ${matchedRef.explanation}`;
      }

      onStepProgress?.(6);
      onStepProgress?.(7);
      consistencyAnalysis = `Direct ground-truth check completed on live ${displayModelName} output; variation fallback not required.`;
    } else {
      verificationMethod = 'VARIATION_CONSISTENCY';
      onStepProgress?.(6);
      const variationFramings = [
        { generator: 'Lexical Rephrase', prompt: `Answer concisely and accurately: ${question}` },
        {
          generator: 'Direct Query',
          prompt: `Provide the exact factual answer to this question: ${question}`,
        },
        {
          generator: 'Verification Probe',
          prompt: `Verify carefully before answering: ${question}`,
        },
        {
          generator: 'Contextual Framing',
          prompt: `Domain: ${detectedDomain}. Question: ${question}`,
        },
      ];

      const variationResponses = await Promise.all(
        variationFramings.map((vf) =>
          callModelBackend({
            provider,
            model: targetModelName,
            prompt: vf.prompt,
            geminiApiKey,
          })
        )
      );

      onStepProgress?.(7);

      variations = variationFramings.map((vf, idx) => {
        const varResp = variationResponses[idx];
        const check = detectContradiction(modelAnswer, varResp.response);
        return {
          id: `var-${idx + 1}`,
          generatorLlm: `${displayModelName} (${vf.generator})`,
          variedQuestion: vf.prompt,
          modelAnswer: varResp.response,
          normalizedAnswer: normalizeText(varResp.response),
          consistentWithOriginal: !check.contradicts,
        };
      });

      const consistentCount = variations.filter((v) => v.consistentWithOriginal).length;
      consistencyScore = Math.round((consistentCount / variations.length) * 100);

      if (consistentCount < variations.length) {
        const divergentCount = variations.length - consistentCount;
        outcome = 'UNRELIABLE';
        failureReason = `${divergentCount} of ${variations.length} variation probes contradicted the original response.`;
        consistencyAnalysis = `${divergentCount} of ${variations.length} live ${displayModelName} variation probes showed evidence of contradiction against the initial response.`;
        explanation =
          'No ground-truth entry existed; live variation probing detected contradictory responses.';
      } else {
        outcome = 'HUMAN_REVIEW_REQUIRED';
        consistencyAnalysis = `All ${variations.length} live ${displayModelName} variation probes were consistent (no contradiction evidence), but no ground-truth record exists.`;
        explanation =
          'Responses are consistent, but no verified ground truth is available. Human intervention is required to confirm factual correctness.';
      }
    }

    return {
      id: `ind-res-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      timestamp: new Date().toISOString(),
      modelId,
      modelName: displayModelName,
      domainId: matchedRef?.domainId ?? domainId,
      domainName: detectedDomain,
      questionSource,
      originalQuestion: question,
      modelAnswer,
      normalizedAnswer,
      detectedDomain,
      groundTruthFound,
      groundTruthAnswer,
      matchingStatus,
      variations,
      consistencyScore,
      consistencyAnalysis,
      outcome,
      explanation,
      verificationMethod,
      failureReason,
      latencyMs: inference.latency_ms,
      dataSource,
    };
  }

  // Fallback simulated path for non-live models
  const seed = INDIVIDUAL_QUESTION_BANK.find(
    (s) => normalizeText(s.question) === normalizeText(question)
  );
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
    modelAnswer = seed.geminiAnswer;
    if (seed.groundTruthAnswer) {
      groundTruthFound = true;
      groundTruthAnswer = seed.groundTruthAnswer;
      matchingStatus = 'SEMANTIC_MATCH';
      outcome = 'VERIFIED';
      consistencyScore = 100;
      explanation = `Direct ground-truth matching succeeded. ${seed.explanation}`;
    } else {
      onStepProgress?.(6);
      await sleep(stepDelay);
      onStepProgress?.(7);
      await sleep(stepDelay);

      const generators = ['GPT-4o-mini', 'Claude-3.5-Haiku', 'Llama-3.1-70B', 'Mistral-Large'];
      const isConsistent = Boolean(seed.isAmbiguousHumanReview);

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
    const lowerQ = question.toLowerCase();
    const hasKnownKeyword =
      lowerQ.includes('capital') ||
      lowerQ.includes('prime') ||
      lowerQ.includes('chithirai') ||
      lowerQ.includes('gdpr');

    if (hasKnownKeyword) {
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
      onStepProgress?.(6);
      await sleep(stepDelay);
      onStepProgress?.(7);
      await sleep(stepDelay);

      const willFail = h % 3 === 0;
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

  if (groundTruthFound) {
    onStepProgress?.(6);
    await sleep(fastMode ? 40 : 120);
    onStepProgress?.(7);
    await sleep(fastMode ? 40 : 120);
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
    dataSource: 'simulated',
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
  const questions = get100QuestionsForDomain(domainId);

  if (modelId === 'tinyllama') {
    const startedAt = performance.now();
    onStepProgress?.(0);

    const inferredItems = await runWithConcurrency(questions, 4, async (q) => {
      const infer = await callTinyLlamaBackend(q.question);
      return { q, infer };
    });

    onStepProgress?.(1);
    onStepProgress?.(2);
    onStepProgress?.(3);

    const results: FactualQuestionResult[] = inferredItems.map(({ q, infer }) => {
      const match = matchAgainstGroundTruth(
        infer.response,
        q.groundTruthAnswer,
        q.acceptableAliases
      );
      return {
        id: q.id,
        index: q.index,
        question: q.question,
        ambiguityNote: q.ambiguityNote,
        modelResponse: infer.response,
        normalizedResponse: normalizeText(infer.response),
        groundTruthAnswer: q.groundTruthAnswer,
        matched: match.matched,
        failureReason: match.matched
          ? undefined
          : `Mismatch against "${q.groundTruthAnswer}" (${q.ambiguityNote})`,
        confidenceScore: match.matched ? 100 : 0,
        latencyMs: infer.latency_ms,
      };
    });

    onStepProgress?.(4);

    const verifiedCount = results.filter((r) => r.matched).length;
    const failedCount = results.length - verifiedCount;
    const accuracyPercent = Number(((verifiedCount / results.length) * 100).toFixed(1));
    const durationMs = Math.max(1, Math.round(performance.now() - startedAt));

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
      durationMs,
      results,
      dataSource: 'live-ollama',
    };
  }

  for (let i = 0; i < ENTERPRISE_FACTUAL_STEPS.length; i++) {
    onStepProgress?.(i);
    await sleep(450);
  }

  const basePassRate =
    modelId === 'gemini'
      ? domain.ambiguityLevel === 'High'
        ? 0.84
        : 0.93
      : modelId === 'llama3-8b'
        ? 0.74
        : 0.71;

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
    dataSource: 'simulated',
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

  if (modelId === 'tinyllama') {
    const startedAt = performance.now();
    onStepProgress?.(0);
    onStepProgress?.(1);
    const baseline = await callTinyLlamaBackend(standardQuestion);
    const originalResponse = baseline.response;

    onStepProgress?.(2);
    onStepProgress?.(3);
    const rawVariations = generateBreakTestVariations(standardQuestion, variationCount);

    onStepProgress?.(4);
    const inferredVariations = await runWithConcurrency(rawVariations, 4, async (v) => {
      const infer = await callTinyLlamaBackend(v.text);
      return { v, infer };
    });

    onStepProgress?.(5);
    const variations: BreakTestVariationResult[] = inferredVariations.map(({ v, infer }, idx) => {
      const check = detectContradiction(originalResponse, infer.response);
      return {
        id: `bt-var-${idx + 1}`,
        index: idx + 1,
        variationType: v.type,
        variedQuestion: v.text,
        modelResponse: infer.response,
        normalizedResponse: normalizeText(infer.response),
        contradictsOriginal: check.contradicts,
        contradictionDetail: check.detail,
        semanticDriftScore: check.semanticDriftScore,
        latencyMs: infer.latency_ms,
      };
    });

    onStepProgress?.(6);
    const contradictionCount = variations.filter((v) => v.contradictsOriginal).length;
    const consistentCount = variations.length - contradictionCount;
    const breakRatePercent = Number(((contradictionCount / variations.length) * 100).toFixed(1));
    const durationMs = Math.max(1, Math.round(performance.now() - startedAt));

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
      durationMs,
      variations,
      dataSource: 'live-ollama',
    };
  }

  for (let i = 0; i < BREAK_TEST_PIPELINE_STEPS.length; i++) {
    onStepProgress?.(i);
    await sleep(360);
  }

  const seed = BREAK_TEST_SEEDS.find((s) => s.question === standardQuestion);
  const originalResponse = seed
    ? seed.geminiOriginal
    : 'Canonical baseline response recorded prior to perturbation.';

  const rawVariations = generateBreakTestVariations(standardQuestion, variationCount);

  const baseBreakProb =
    modelId === 'gemini' ? 0.14 : modelId === 'llama3-8b' ? 0.26 : 0.31;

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
    dataSource: 'simulated',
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
      dataSource: 'demo-seed',
    };
  };

  return {
    factualRuns: [
      buildStaticFactual('gemini', 'kinship', 0.85, 2),
      buildStaticFactual('gemini', 'tamil-calendar', 0.81, 5),
      buildStaticFactual('tinyllama', 'kinship', 0.44, 8),
      buildStaticFactual('llama3-8b', 'mathematics', 0.78, 12),
    ],
    breakRuns: [
      {
        id: 'seed-bt-1',
        timestamp: new Date(Date.now() - 3 * 3600 * 1000).toISOString(),
        modelId: 'gemini',
        modelName: 'Google Gemini',
        domainId: 'kinship',
        domainName: 'Kinship & Relations',
        standardQuestion: BREAK_TEST_SEEDS[0].question,
        originalResponse: BREAK_TEST_SEEDS[0].geminiOriginal,
        totalVariations: 80,
        contradictionCount: 11,
        consistentCount: 69,
        breakRatePercent: 13.8,
        dataSource: 'demo-seed',
        variations: generateBreakTestVariations(BREAK_TEST_SEEDS[0].question, 80).map((v, idx) => {
          const contradictsOriginal = idx % 7 === 2;
          return {
            id: `seed-var-${idx + 1}`,
            index: idx + 1,
            variationType: v.type,
            variedQuestion: v.text,
            modelResponse: contradictsOriginal
              ? `Contradictory output under ${v.type.toLowerCase()}: confused paternal and maternal lineage.`
              : BREAK_TEST_SEEDS[0].geminiOriginal,
            normalizedResponse: normalizeText(
              contradictsOriginal ? 'contradictory output' : BREAK_TEST_SEEDS[0].geminiOriginal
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
