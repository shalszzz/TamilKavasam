export type UserRole = 'individual' | 'enterprise';

export interface UserSession {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  organization?: string;
}

export type IndividualNavTab =
  | 'overview'
  | 'test-model'
  | 'random-questions'
  | 'test-history'
  | 'catch-rate';

export type EnterpriseNavTab =
  | 'overview'
  | 'factual-testing'
  | 'break-testing'
  | 'failure-analysis'
  | 'analytics'
  | 'test-history';

export type LLMId = 'gemini' | 'tinyllama' | 'llama3-8b' | 'mistral-7b';

export interface LLMModel {
  id: LLMId;
  name: string;
  provider: string;
  parameters: string;
  badge?: string;
  tier: 'Frontier' | 'Compact' | 'Open-Weight';
  description: string;
  availableForIndividual: boolean;
}

export type DomainId =
  | 'kinship'
  | 'tamil-calendar'
  | 'mathematics'
  | 'general-science'
  | 'legal-compliance';

export interface DomainInfo {
  id: DomainId;
  name: string;
  description: string;
  ambiguityLevel: 'High' | 'Medium' | 'Low';
  questionCount: number;
}

export type TestOutcome = 'VERIFIED' | 'UNRELIABLE' | 'HUMAN_REVIEW_REQUIRED';

export type DataSourceMode = 'live-ollama' | 'live-gemini' | 'simulated' | 'demo-seed';

export type VerificationMethod = 'DIRECT_GROUND_TRUTH' | 'VARIATION_CONSISTENCY';

export interface VariationCheck {
  id: string;
  generatorLlm: string;
  variedQuestion: string;
  modelAnswer: string;
  normalizedAnswer: string;
  consistentWithOriginal: boolean;
}

export interface IndividualTestResult {
  id: string;
  timestamp: string;
  modelId: LLMId;
  modelName: string;
  domainId: DomainId;
  domainName: string;
  questionSource: 'random' | 'custom';
  originalQuestion: string;
  modelAnswer: string;
  normalizedAnswer: string;
  detectedDomain: string;
  groundTruthFound: boolean;
  groundTruthAnswer?: string;
  matchingStatus: 'EXACT_MATCH' | 'SEMANTIC_MATCH' | 'MISMATCH' | 'NO_GROUND_TRUTH';
  variations: VariationCheck[];
  consistencyScore: number; // 0-100
  consistencyAnalysis: string;
  outcome: TestOutcome;
  explanation: string;
  verificationMethod?: VerificationMethod;
  failureReason?: string;
  latencyMs: number;
  dataSource?: DataSourceMode;
}

export interface CatchRateSession {
  id: string;
  startedAt: string;
  modelId: LLMId;
  modelName: string;
  domainId: DomainId;
  results: IndividualTestResult[];
  totalTests: number;
  unreliableCaught: number;
  verifiedCount: number;
  inconsistentCount: number;
  humanReviewCount: number;
  catchRatePercent: number;
  dataSource?: DataSourceMode;
}

// Enterprise Factual Reliability Testing (100 questions per domain)
export interface FactualQuestionItem {
  id: string;
  index: number;
  domainId: DomainId;
  question: string;
  ambiguityNote: string;
  groundTruthAnswer: string;
  acceptableAliases: string[];
}

export interface FactualQuestionResult {
  id: string;
  index: number;
  question: string;
  ambiguityNote: string;
  modelResponse: string;
  normalizedResponse: string;
  groundTruthAnswer: string;
  matched: boolean;
  failureReason?: string;
  confidenceScore: number;
  latencyMs?: number;
}

export interface FactualTestRun {
  id: string;
  timestamp: string;
  modelId: LLMId;
  modelName: string;
  domainId: DomainId;
  domainName: string;
  totalQuestions: number;
  verifiedCount: number;
  failedCount: number;
  accuracyPercent: number;
  durationMs: number;
  results: FactualQuestionResult[];
  dataSource?: DataSourceMode;
}

// Enterprise AI Break Test (50-100 variations)
export type BreakVariationType =
  | 'Lexical Change'
  | 'Paraphrasing'
  | 'Cliff-Bisection'
  | 'Contextual Modification';

export interface BreakTestVariationResult {
  id: string;
  index: number;
  variationType: BreakVariationType;
  variedQuestion: string;
  modelResponse: string;
  normalizedResponse: string;
  contradictsOriginal: boolean;
  contradictionDetail?: string;
  semanticDriftScore: number; // 0-100
  latencyMs?: number;
}

export interface BreakTestRun {
  id: string;
  timestamp: string;
  modelId: LLMId;
  modelName: string;
  domainId: DomainId;
  domainName: string;
  standardQuestion: string;
  originalResponse: string;
  totalVariations: number;
  contradictionCount: number;
  consistentCount: number;
  breakRatePercent: number;
  durationMs?: number;
  variations: BreakTestVariationResult[];
  dataSource?: DataSourceMode;
}
