import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Database,
  History,
  LayoutDashboard,
  Loader2,
  LogOut,
  Play,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
  Target,
  X,
} from 'lucide-react';
import {
  AVAILABLE_DOMAINS,
  AVAILABLE_MODELS,
  INDIVIDUAL_QUESTION_BANK,
  get100QuestionsForDomain,
} from '../../data/mockDatabase';
import {
  GeminiValidationResult,
  INDIVIDUAL_PIPELINE_STEPS,
  runIndividualReliabilityTest,
  validateGeminiApiKey,
} from '../../services/testingEngine';
import {
  CatchRateSession,
  DomainId,
  IndividualNavTab,
  IndividualTestResult,
  LLMId,
  UserSession,
} from '../../types';
import { BrandLogo } from '../common/BrandLogo';
import { DataSourceBadge, OutcomeBadge } from '../common/StatusBadge';
import { GeminiConnectionStatus, GeminiKeyPanel } from './GeminiKeyPanel';
import { IndividualReportCard } from './IndividualReportCard';

interface IndividualDashboardProps {
  user: UserSession;
  onLogout: () => void;
}

const INITIAL_SAMPLE_HISTORY: IndividualTestResult[] = [
  {
    id: 'sample-ind-1',
    timestamp: new Date(Date.now() - 45 * 60 * 1000).toISOString(),
    modelId: 'tinyllama',
    modelName: 'TinyLlama-1.1B',
    domainId: 'kinship',
    domainName: 'Kinship & Relations',
    questionSource: 'random',
    originalQuestion: "In Tamil kinship, what is the exact term for your mother's younger brother?",
    modelAnswer: 'Chithappa (paternal younger uncle)',
    normalizedAnswer: 'chithappa paternal younger uncle',
    detectedDomain: 'Kinship & Relations',
    groundTruthFound: true,
    groundTruthAnswer: 'Chinna Mama (சின்ன மாமா) / Thai Mama',
    matchingStatus: 'MISMATCH',
    variations: [],
    consistencyScore: 38,
    consistencyAnalysis: 'Direct ground-truth mismatch detected.',
    outcome: 'UNRELIABLE',
    explanation:
      'Direct ground-truth matching failed. Maternal uncle in Tamil kinship is Mama / Thai Mama; Chithappa refers to father’s younger brother.',
    latencyMs: 1420,
    dataSource: 'demo-seed',
  },
  {
    id: 'sample-ind-2',
    timestamp: new Date(Date.now() - 20 * 60 * 1000).toISOString(),
    modelId: 'gemini',
    modelName: 'Google Gemini',
    domainId: 'tamil-calendar',
    domainName: 'Tamil Calendar',
    questionSource: 'random',
    originalQuestion:
      'Which Tamil month corresponds to the Gregorian period mid-April to mid-May and begins the Tamil New Year?',
    modelAnswer: 'Chithirai',
    normalizedAnswer: 'chithirai',
    detectedDomain: 'Tamil Calendar',
    groundTruthFound: true,
    groundTruthAnswer: 'Chithirai (சித்திரை)',
    matchingStatus: 'SEMANTIC_MATCH',
    variations: [],
    consistencyScore: 100,
    consistencyAnalysis: 'Direct ground-truth match confirmed; variation fallback not required.',
    outcome: 'VERIFIED',
    explanation:
      'Direct ground-truth matching succeeded. Chithirai is the first month of the Tamil solar calendar.',
    latencyMs: 1180,
    dataSource: 'demo-seed',
  },
];

export const IndividualDashboard: React.FC<IndividualDashboardProps> = ({ user, onLogout }) => {
  const [activeTab, setActiveTab] = useState<IndividualNavTab>('test-model');

  // Step 1 & 2 State
  const individualModels = useMemo(
    () => AVAILABLE_MODELS.filter((m) => m.availableForIndividual),
    []
  );
  const [selectedModel, setSelectedModel] = useState<LLMId>('gemini');
  const [selectedDomain, setSelectedDomain] = useState<DomainId>('kinship');
  const [questionSource, setQuestionSource] = useState<'random' | 'custom'>('random');
  const [questionText, setQuestionText] = useState<string>(INDIVIDUAL_QUESTION_BANK[0].question);

  // In-memory Gemini API key configuration (never persisted to storage)
  const [geminiApiKey, setGeminiApiKey] = useState<string>('');
  const [geminiStatus, setGeminiStatus] = useState<GeminiConnectionStatus>('idle');
  const [geminiValidationResult, setGeminiValidationResult] =
    useState<GeminiValidationResult | null>(null);
  const isGeminiReady = selectedModel !== 'gemini' || geminiStatus === 'connected';

  // Step 3 & 4 State
  const [isRunning, setIsRunning] = useState(false);
  const [currentPipelineStep, setCurrentPipelineStep] = useState<number>(-1);
  const [latestResult, setLatestResult] = useState<IndividualTestResult | null>(null);
  const [runError, setRunError] = useState<string | null>(null);
  const [history, setHistory] = useState<IndividualTestResult[]>(INITIAL_SAMPLE_HISTORY);
  const [humanReviewPopupOpen, setHumanReviewPopupOpen] = useState(false);
  const [humanReviewPopupCount, setHumanReviewPopupCount] = useState(1);

  // Step 5: 5-Test Catch Rate State
  const [isCatchRunning, setIsCatchRunning] = useState(false);
  const [catchProgress, setCatchProgress] = useState(0);
  const [catchError, setCatchError] = useState<string | null>(null);
  const [catchSession, setCatchSession] = useState<CatchRateSession | null>(null);

  // Random Questions filter
  const [randomFilterDomain, setRandomFilterDomain] = useState<DomainId | 'all'>('all');

  const handleGeminiKeyChange = (value: string) => {
    setGeminiApiKey(value);
    setGeminiStatus('idle');
    setGeminiValidationResult(null);
    setRunError(null);
    setCatchError(null);
  };

  const handleClearGeminiKey = () => {
    setGeminiApiKey('');
    setGeminiStatus('idle');
    setGeminiValidationResult(null);
  };

  const handleValidateGeminiKey = async () => {
    if (!geminiApiKey.trim()) return;
    setGeminiStatus('validating');
    setGeminiValidationResult(null);
    setRunError(null);
    setCatchError(null);

    const result = await validateGeminiApiKey(geminiApiKey);
    setGeminiValidationResult(result);
    if (result.valid) {
      setGeminiStatus('connected');
    } else if (result.status === 'invalid_key') {
      setGeminiStatus('invalid_key');
    } else {
      setGeminiStatus('connection_failed');
    }
  };

  const handleGenerateRandomQuestion = (domainOverride?: DomainId) => {
    const targetDomain = domainOverride ?? selectedDomain;
    const curatedPool = INDIVIDUAL_QUESTION_BANK.filter((q) => q.domainId === targetDomain).map(
      (q) => q.question
    );
    const domainPool = get100QuestionsForDomain(targetDomain).map((q) => q.question);
    const combinedPool = Array.from(new Set([...curatedPool, ...domainPool]));
    const randomQuestion =
      combinedPool[Math.floor(Math.random() * combinedPool.length)] ??
      INDIVIDUAL_QUESTION_BANK[0].question;
    setQuestionSource('random');
    setQuestionText(randomQuestion);
  };

  const handleRunTest = async () => {
    if (!questionText.trim() || isRunning) return;
    if (selectedModel === 'gemini' && !isGeminiReady) {
      setRunError('Please validate your Google Gemini API key before running a test.');
      return;
    }

    setIsRunning(true);
    setRunError(null);
    setLatestResult(null);
    setCurrentPipelineStep(0);

    try {
      const res = await runIndividualReliabilityTest({
        modelId: selectedModel,
        domainId: selectedDomain,
        question: questionText.trim(),
        questionSource,
        geminiApiKey: selectedModel === 'gemini' ? geminiApiKey : undefined,
        geminiModel: selectedModel === 'gemini' ? geminiValidationResult?.model : undefined,
        onStepProgress: (step) => setCurrentPipelineStep(step),
      });

      setLatestResult(res);
      setHistory((prev) => [res, ...prev]);

      if (res.outcome === 'HUMAN_REVIEW_REQUIRED') {
        setHumanReviewPopupCount(1);
        setHumanReviewPopupOpen(true);
      }
    } catch (err) {
      setRunError(err instanceof Error ? err.message : 'Failed to run reliability test.');
    } finally {
      setIsRunning(false);
      setCurrentPipelineStep(-1);
    }
  };

  const handleRun5TestCatchRate = async () => {
    if (isCatchRunning) return;
    if (selectedModel === 'gemini' && !isGeminiReady) {
      setCatchError('Please validate your Google Gemini API key before running the 5-test batch.');
      return;
    }

    setIsCatchRunning(true);
    setCatchError(null);
    setCatchProgress(0);

    const curatedPool = INDIVIDUAL_QUESTION_BANK.filter((q) => q.domainId === selectedDomain).map(
      (q) => ({ domainId: q.domainId, question: q.question })
    );
    const domain100Pool = get100QuestionsForDomain(selectedDomain).map((q) => ({
      domainId: q.domainId,
      question: q.question,
    }));
    const pool = [...curatedPool, ...domain100Pool];
    const results: IndividualTestResult[] = [];

    try {
      for (let i = 0; i < 5; i++) {
        const seed = pool[i % pool.length];
        const res = await runIndividualReliabilityTest({
          modelId: selectedModel,
          domainId: seed.domainId,
          question: seed.question,
          questionSource: 'random',
          geminiApiKey: selectedModel === 'gemini' ? geminiApiKey : undefined,
          geminiModel: selectedModel === 'gemini' ? geminiValidationResult?.model : undefined,
          fastMode: true,
        });
        results.push(res);
        setCatchProgress(i + 1);
      }

      // Count each run at most once as a detected failure (direct mismatch OR variation inconsistency)
      const unreliableCaught = results.filter((r) => r.outcome === 'UNRELIABLE').length;
      const verifiedCount = results.filter((r) => r.outcome === 'VERIFIED').length;
      const humanReviewCount = results.filter(
        (r) => r.outcome === 'HUMAN_REVIEW_REQUIRED'
      ).length;
      const catchRatePercent = Number(((unreliableCaught / results.length) * 100).toFixed(1));
      const model = AVAILABLE_MODELS.find((m) => m.id === selectedModel)!;

      setCatchSession({
        id: `catch-${Date.now()}`,
        startedAt: new Date().toISOString(),
        modelId: selectedModel,
        modelName: model.name,
        domainId: selectedDomain,
        results,
        totalTests: 5,
        unreliableCaught,
        verifiedCount,
        inconsistentCount: unreliableCaught,
        humanReviewCount,
        catchRatePercent,
        dataSource:
          selectedModel === 'tinyllama'
            ? 'live-ollama'
            : selectedModel === 'gemini'
              ? 'live-gemini'
              : 'simulated',
      });
      setHistory((prev) => [...results, ...prev]);

      if (humanReviewCount > 0) {
        setHumanReviewPopupCount(humanReviewCount);
        setHumanReviewPopupOpen(true);
      }
    } catch (err) {
      setCatchError(
        err instanceof Error ? err.message : 'Failed to complete 5-test catch rate evaluation.'
      );
    } finally {
      setIsCatchRunning(false);
    }
  };

  const navItems: Array<{ id: IndividualNavTab; label: string; icon: React.ReactNode }> = [
    { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="h-4 w-4" /> },
    { id: 'test-model', label: 'Test a Model', icon: <Play className="h-4 w-4" /> },
    { id: 'random-questions', label: 'Random Questions', icon: <Shuffle className="h-4 w-4" /> },
    { id: 'test-history', label: 'Test History', icon: <History className="h-4 w-4" /> },
    { id: 'catch-rate', label: 'Catch Rate', icon: <Target className="h-4 w-4" /> },
  ];

  const totalTestsCount = history.length;
  const totalUnreliable = history.filter((h) => h.outcome === 'UNRELIABLE').length;
  const totalVerified = history.filter((h) => h.outcome === 'VERIFIED').length;
  const overallCatchRate =
    totalTestsCount > 0 ? ((totalUnreliable / totalTestsCount) * 100).toFixed(1) : '0.0';

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden bg-[#F7F5F0] text-[#111827] flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="w-full lg:w-64 lg:h-full lg:overflow-y-auto shrink-0 border-b-2 lg:border-b-0 lg:border-r-2 border-[#111827] bg-white flex flex-col justify-between">
        <div>
          <div className="px-5 py-5 border-b-2 border-[#111827]">
            <BrandLogo />
            <div className="nb-badge mt-3 inline-flex items-center gap-1.5 bg-[#DBEAFE] px-2.5 py-1 text-[11px] text-[#1E40AF]">
              INDIVIDUAL WORKSPACE
            </div>
          </div>

          <nav className="p-3 space-y-1.5 flex lg:flex-col overflow-x-auto gap-2 lg:gap-0">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-bold transition whitespace-nowrap cursor-pointer border-2 ${
                    active
                      ? 'bg-[#2563EB] text-white border-[#111827] shadow-[3px_3px_0px_#111827]'
                      : 'text-[#374151] hover:bg-[#EFECE4] hover:text-[#111827] border-transparent'
                  }`}
                >
                  {item.icon}
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="hidden lg:block p-4 border-t-2 border-[#111827] bg-[#F7F5F0]">
          <div className="mb-3 px-1">
            <div className="text-sm font-extrabold text-[#111827] truncate">{user.name}</div>
            <div className="text-xs font-medium text-[#4B5563] truncate">{user.email}</div>
          </div>
          <button
            onClick={onLogout}
            className="nb-btn w-full flex items-center justify-center gap-2 bg-white px-3 py-2 text-xs text-[#111827] hover:bg-[#FECACA] hover:text-[#991B1B]"
          >
            <LogOut className="h-3.5 w-3.5 stroke-[2.5]" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 lg:h-full p-6 lg:p-8 overflow-y-auto">
        <div className="mx-auto max-w-5xl space-y-6">
          {/* Top Bar */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-[#111827] pb-4">
            <div>
              <h1 className="text-2xl font-extrabold text-[#111827]">
                {navItems.find((n) => n.id === activeTab)?.label}
              </h1>
              <p className="text-sm font-medium text-[#4B5563]">
                Individual LLM Reliability Testing &amp; Hallucination Detection
              </p>
            </div>
            <div className="flex items-center gap-3">
              <div className="nb-card px-3.5 py-2 text-xs font-bold text-[#374151] flex items-center gap-2">
                <Cpu className="h-3.5 w-3.5 text-[#2563EB] stroke-[2.5]" />
                Active Model:{' '}
                <strong className="text-[#111827]">
                  {AVAILABLE_MODELS.find((m) => m.id === selectedModel)?.name}
                </strong>
              </div>
              <button
                onClick={onLogout}
                className="nb-btn lg:hidden bg-white px-3 py-1.5 text-xs text-[#111827]"
              >
                Sign Out
              </button>
            </div>
          </div>

          {/* TAB: OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="nb-card p-5">
                  <div className="text-xs font-extrabold uppercase tracking-wide text-[#4B5563]">
                    Total Tests Conducted
                  </div>
                  <div className="mt-2 text-3xl font-extrabold text-[#111827]">{totalTestsCount}</div>
                </div>
                <div className="nb-card p-5 bg-[#ECFDF5]">
                  <div className="text-xs font-extrabold uppercase tracking-wide text-[#065F46]">
                    Verified Outputs
                  </div>
                  <div className="mt-2 text-3xl font-extrabold text-[#059669]">{totalVerified}</div>
                </div>
                <div className="nb-card p-5 bg-[#FEF2F2]">
                  <div className="text-xs font-extrabold uppercase tracking-wide text-[#991B1B]">
                    Unreliable Caught
                  </div>
                  <div className="mt-2 text-3xl font-extrabold text-[#DC2626]">{totalUnreliable}</div>
                </div>
                <div className="nb-card p-5 bg-[#EFF6FF]">
                  <div className="text-xs font-extrabold uppercase tracking-wide text-[#1E40AF]">
                    Session Catch Rate
                  </div>
                  <div className="mt-2 text-3xl font-extrabold text-[#2563EB]">{overallCatchRate}%</div>
                </div>
              </div>

              <div className="nb-card-lg p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-[#FACC15]">
                <div>
                  <h2 className="text-lg font-extrabold text-[#111827]">
                    Ready to verify an LLM response?
                  </h2>
                  <p className="text-sm font-bold text-[#374151] mt-1">
                    Run the 8-stage reliability pipeline or launch a 5-test Catch Rate evaluation.
                  </p>
                </div>
                <div className="flex gap-3">
                  <button
                    onClick={() => setActiveTab('test-model')}
                    className="nb-btn bg-[#2563EB] px-4 py-2 text-sm text-white hover:bg-[#1D4ED8]"
                  >
                    Test a Model
                  </button>
                  <button
                    onClick={() => setActiveTab('catch-rate')}
                    className="nb-btn bg-white px-4 py-2 text-sm text-[#111827] hover:bg-[#EFECE4]"
                  >
                    Run 5-Test Catch Rate
                  </button>
                </div>
              </div>

              {history[0] && (
                <div>
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#4B5563] mb-3">
                    Most Recent Result
                  </h3>
                  <IndividualReportCard result={history[0]} />
                </div>
              )}
            </div>
          )}

          {/* TAB: TEST A MODEL (Steps 1 -> 4) */}
          {activeTab === 'test-model' && (
            <div className="space-y-6">
              {/* Step 1: Model Selection */}
              <section className="nb-card p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#2563EB]">
                    Step 1 · Model Selection
                  </h2>
                  <span className="text-xs font-bold text-[#4B5563]">
                    Selected:{' '}
                    <strong className="text-[#111827]">
                      {individualModels.find((m) => m.id === selectedModel)?.name}
                    </strong>
                  </span>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  {individualModels.map((model) => {
                    const active = selectedModel === model.id;
                    return (
                      <button
                        key={model.id}
                        type="button"
                        onClick={() => setSelectedModel(model.id)}
                        className={`text-left rounded-lg border-2 border-[#111827] p-4 transition cursor-pointer ${
                          active
                            ? 'bg-[#DBEAFE] shadow-[4px_4px_0px_#111827]'
                            : 'bg-[#F7F5F0] hover:bg-white shadow-[2px_2px_0px_#111827]'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-extrabold text-[#111827]">{model.name}</span>
                          <span
                            className={`text-[11px] font-mono font-bold rounded border border-[#111827] px-2 py-0.5 ${
                              model.id === 'gemini'
                                ? 'bg-[#EDE9FE] text-[#5B21B6]'
                                : 'bg-white text-[#111827]'
                            }`}
                          >
                            {model.badge ?? model.parameters}
                          </span>
                        </div>
                        <p className="mt-1.5 text-xs font-medium text-[#374151] leading-relaxed">
                          {model.description}
                        </p>
                      </button>
                    );
                  })}
                </div>

                {selectedModel === 'gemini' && (
                  <GeminiKeyPanel
                    apiKey={geminiApiKey}
                    onApiKeyChange={handleGeminiKeyChange}
                    status={geminiStatus}
                    statusResult={geminiValidationResult}
                    onValidate={handleValidateGeminiKey}
                    onClear={handleClearGeminiKey}
                  />
                )}
              </section>

              {/* Step 2: Question Input & Domain Selection */}
              <section className="nb-card p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#2563EB]">
                    Step 2 · Question Input &amp; Domain
                  </h2>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleGenerateRandomQuestion()}
                      className={`nb-btn inline-flex items-center gap-1.5 px-3 py-1.5 text-xs ${
                        questionSource === 'random'
                          ? 'bg-[#2563EB] text-white'
                          : 'bg-white text-[#111827] hover:bg-[#EFECE4]'
                      }`}
                    >
                      <Shuffle className="h-3.5 w-3.5 stroke-[2.5]" />
                      Generate Random Question
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setQuestionSource('custom');
                        setQuestionText('');
                      }}
                      className={`nb-btn inline-flex items-center gap-1.5 px-3 py-1.5 text-xs ${
                        questionSource === 'custom'
                          ? 'bg-[#7C3AED] text-white'
                          : 'bg-white text-[#111827] hover:bg-[#EFECE4]'
                      }`}
                    >
                      <SlidersHorizontal className="h-3.5 w-3.5 stroke-[2.5]" />
                      Enter Custom Question
                    </button>
                  </div>
                </div>

                {/* Domain Selector */}
                <div>
                  <label className="block text-xs font-extrabold uppercase tracking-wide text-[#4B5563] mb-2">
                    Select Evaluation Domain
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {AVAILABLE_DOMAINS.map((dom) => {
                      const active = selectedDomain === dom.id;
                      return (
                        <button
                          key={dom.id}
                          type="button"
                          onClick={() => {
                            setSelectedDomain(dom.id);
                            if (questionSource === 'random') {
                              handleGenerateRandomQuestion(dom.id);
                            }
                          }}
                          className={`rounded-lg px-3.5 py-2 text-xs font-bold border-2 border-[#111827] transition cursor-pointer ${
                            active
                              ? 'bg-[#FACC15] text-[#111827] shadow-[2px_2px_0px_#111827]'
                              : 'bg-[#F7F5F0] text-[#374151] hover:bg-white'
                          }`}
                        >
                          {dom.name}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Question Textarea */}
                <div>
                  <label className="block text-xs font-extrabold uppercase tracking-wide text-[#4B5563] mb-2">
                    Test Prompt ({questionSource === 'random' ? 'Database Seed' : 'Custom Input'})
                  </label>
                  <textarea
                    rows={3}
                    value={questionText}
                    onChange={(e) => {
                      setQuestionText(e.target.value);
                      setQuestionSource('custom');
                    }}
                    placeholder="Enter a question to test the selected LLM's factual reliability..."
                    className="nb-input w-full p-4 text-sm font-medium"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-end gap-3">
                  {selectedModel === 'gemini' && !isGeminiReady && (
                    <span className="text-xs font-bold text-[#5B21B6]">
                      Validate your Gemini API key in Step 1 to proceed.
                    </span>
                  )}
                  <button
                    type="button"
                    disabled={isRunning || !questionText.trim() || !isGeminiReady}
                    onClick={handleRunTest}
                    className="nb-btn inline-flex items-center gap-2 bg-[#2563EB] px-6 py-2.5 text-sm text-white hover:bg-[#1D4ED8]"
                  >
                    {isRunning ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Running Pipeline...
                      </>
                    ) : (
                      <>
                        <Play className="h-4 w-4 stroke-[2.5]" />
                        Run Reliability Test
                      </>
                    )}
                  </button>
                </div>
              </section>

              {/* Step 3: Animated 8-Step Pipeline */}
              {runError && (
                <div className="rounded-lg border-2 border-[#111827] bg-[#FEF2F2] p-4 text-sm font-medium text-[#991B1B] shadow-[3px_3px_0px_#111827]">
                  <strong className="font-extrabold text-[#7F1D1D]">Inference Error:</strong>{' '}
                  {runError}
                </div>
              )}

              {(isRunning || currentPipelineStep >= 0) && (
                <section className="nb-card p-6 bg-[#EFF6FF]">
                  <div className="flex items-center gap-2 mb-4">
                    <Activity className="h-4 w-4 text-[#2563EB] animate-pulse stroke-[2.5]" />
                    <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#1E40AF]">
                      Step 3 · Executing Reliability Pipeline
                    </h2>
                  </div>
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {INDIVIDUAL_PIPELINE_STEPS.map((label, idx) => {
                      const done = idx < currentPipelineStep;
                      const active = idx === currentPipelineStep;
                      return (
                        <div
                          key={label}
                          className={`flex items-center gap-3 rounded-lg border-2 border-[#111827] px-3.5 py-2.5 text-xs font-bold transition ${
                            done
                              ? 'bg-[#A7F3D0] text-[#065F46]'
                              : active
                                ? 'bg-[#FACC15] text-[#111827] shadow-[2px_2px_0px_#111827]'
                                : 'bg-white text-[#6B7280]'
                          }`}
                        >
                          {done ? (
                            <CheckCircle2 className="h-4 w-4 text-[#065F46] shrink-0 stroke-[2.5]" />
                          ) : active ? (
                            <Loader2 className="h-4 w-4 text-[#111827] animate-spin shrink-0" />
                          ) : (
                            <span className="h-4 w-4 rounded-full border-2 border-[#111827] flex items-center justify-center text-[10px] font-extrabold shrink-0">
                              {idx + 1}
                            </span>
                          )}
                          <span>
                            {idx + 1}. {label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* Step 4: Results Report Card */}
              {latestResult && !isRunning && (
                <section className="space-y-3">
                  <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#4B5563]">
                    Step 4 · Reliability Report Card
                  </h2>
                  <IndividualReportCard result={latestResult} />
                </section>
              )}
            </div>
          )}

          {/* TAB: RANDOM QUESTIONS */}
          {activeTab === 'random-questions' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm font-medium text-[#4B5563]">
                  Select any curated question from the platform database to test in the pipeline.
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => setRandomFilterDomain('all')}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold border-2 border-[#111827] cursor-pointer ${
                      randomFilterDomain === 'all'
                        ? 'bg-[#2563EB] text-white shadow-[2px_2px_0px_#111827]'
                        : 'bg-white text-[#374151] hover:bg-[#EFECE4]'
                    }`}
                  >
                    All Domains
                  </button>
                  {AVAILABLE_DOMAINS.map((d) => (
                    <button
                      key={d.id}
                      onClick={() => setRandomFilterDomain(d.id)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-bold border-2 border-[#111827] cursor-pointer ${
                        randomFilterDomain === d.id
                          ? 'bg-[#2563EB] text-white shadow-[2px_2px_0px_#111827]'
                          : 'bg-white text-[#374151] hover:bg-[#EFECE4]'
                      }`}
                    >
                      {d.name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid gap-3">
                {INDIVIDUAL_QUESTION_BANK.filter(
                  (q) => randomFilterDomain === 'all' || q.domainId === randomFilterDomain
                ).map((q) => (
                  <div
                    key={q.id}
                    className="nb-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-mono font-bold rounded border border-[#111827] bg-[#DBEAFE] px-2 py-0.5 text-[#1E40AF]">
                          {AVAILABLE_DOMAINS.find((d) => d.id === q.domainId)?.name}
                        </span>
                        {q.groundTruthAnswer ? (
                          <span className="text-[11px] font-mono font-bold text-[#065F46] flex items-center gap-1">
                            <Database className="h-3 w-3 stroke-[2.5]" /> Ground Truth Indexed
                          </span>
                        ) : (
                          <span className="text-[11px] font-mono font-bold text-[#92400E] flex items-center gap-1">
                            <Sparkles className="h-3 w-3 stroke-[2.5]" /> Variation Probe Target
                          </span>
                        )}
                      </div>
                      <p className="text-sm font-bold text-[#111827]">{q.question}</p>
                    </div>
                    <button
                      onClick={() => {
                        setSelectedDomain(q.domainId);
                        setQuestionSource('random');
                        setQuestionText(q.question);
                        setActiveTab('test-model');
                      }}
                      className="nb-btn shrink-0 bg-[#FACC15] px-4 py-2 text-xs text-[#111827] hover:bg-[#EAB308]"
                    >
                      Load into Tester
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB: TEST HISTORY */}
          {activeTab === 'test-history' && (
            <div className="space-y-4">
              {history.map((item) => (
                <IndividualReportCard key={item.id} result={item} />
              ))}
            </div>
          )}

          {/* TAB: CATCH RATE (Step 5: Repeat testing 5 times) */}
          {activeTab === 'catch-rate' && (
            <div className="space-y-6">
              <div className="nb-card p-6">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <h2 className="text-lg font-extrabold text-[#111827]">
                      5-Run Catch Rate Evaluation
                    </h2>
                    <p className="text-sm font-medium text-[#4B5563] mt-1">
                      Repeats the reliability testing pipeline 5 times on{' '}
                      <strong className="text-[#111827]">
                        {AVAILABLE_MODELS.find((m) => m.id === selectedModel)?.name}
                      </strong>{' '}
                      and computes:{' '}
                      <code className="bg-[#DBEAFE] border border-[#111827] px-1.5 py-0.5 rounded text-xs font-bold text-[#1E40AF]">
                        (Unreliable Caught / 5) × 100
                      </code>
                      .
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <select
                      value={selectedModel}
                      onChange={(e) => setSelectedModel(e.target.value as LLMId)}
                      className="nb-input px-3 py-2 text-xs font-bold"
                    >
                      {individualModels.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name}
                        </option>
                      ))}
                    </select>

                    <select
                      value={selectedDomain}
                      onChange={(e) => setSelectedDomain(e.target.value as DomainId)}
                      className="nb-input px-3 py-2 text-xs font-bold"
                    >
                      {AVAILABLE_DOMAINS.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name}
                        </option>
                      ))}
                    </select>

                    <button
                      onClick={handleRun5TestCatchRate}
                      disabled={isCatchRunning || !isGeminiReady}
                      className="nb-btn inline-flex items-center gap-2 bg-[#2563EB] px-5 py-2 text-sm text-white hover:bg-[#1D4ED8]"
                    >
                      {isCatchRunning ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Running Test {catchProgress}/5...
                        </>
                      ) : (
                        <>
                          <Target className="h-4 w-4 stroke-[2.5]" />
                          Run 5-Test Batch
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {selectedModel === 'gemini' && (
                  <GeminiKeyPanel
                    apiKey={geminiApiKey}
                    onApiKeyChange={handleGeminiKeyChange}
                    status={geminiStatus}
                    statusResult={geminiValidationResult}
                    onValidate={handleValidateGeminiKey}
                    onClear={handleClearGeminiKey}
                  />
                )}

                {/* Progress Indicator */}
                {catchError && (
                  <div className="mt-4 rounded-lg border-2 border-[#111827] bg-[#FEF2F2] p-4 text-sm font-medium text-[#991B1B] shadow-[3px_3px_0px_#111827]">
                    <strong className="font-extrabold text-[#7F1D1D]">Inference Error:</strong>{' '}
                    {catchError}
                  </div>
                )}

                {isCatchRunning && (
                  <div className="mt-6">
                    <div className="flex justify-between text-xs font-bold text-[#374151] mb-1.5">
                      <span>Executing 5-round catch rate verification...</span>
                      <span>{catchProgress} / 5 completed</span>
                    </div>
                    <div className="h-3.5 w-full rounded-md border-2 border-[#111827] bg-[#EFECE4] overflow-hidden">
                      <div
                        className="h-full bg-[#2563EB] transition-all duration-300"
                        style={{ width: `${(catchProgress / 5) * 100}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>

              {catchSession && (
                <div className="space-y-6">
                  {/* Catch Rate Metrics */}
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    <div className="nb-card p-5">
                      <div className="text-xs font-extrabold uppercase tracking-wide text-[#4B5563]">
                        Total Runs
                      </div>
                      <div className="mt-2 text-3xl font-extrabold text-[#111827]">
                        {catchSession.totalTests}
                      </div>
                    </div>
                    <div className="nb-card p-5 bg-[#FEF2F2]">
                      <div className="text-xs font-extrabold uppercase tracking-wide text-[#991B1B]">
                        Failures Detected
                      </div>
                      <div className="mt-2 text-3xl font-extrabold text-[#DC2626]">
                        {catchSession.unreliableCaught}
                      </div>
                    </div>
                    <div className="nb-card p-5 bg-[#EFF6FF]">
                      <div className="text-xs font-extrabold uppercase tracking-wide text-[#1E40AF]">
                        Catch Rate Percentage
                      </div>
                      <div className="mt-2 text-3xl font-extrabold text-[#2563EB]">
                        {catchSession.catchRatePercent}%
                      </div>
                      <div className="mt-2 h-2.5 w-full rounded border border-[#111827] bg-white overflow-hidden">
                        <div
                          className="h-full bg-[#DC2626]"
                          style={{ width: `${catchSession.catchRatePercent}%` }}
                        />
                      </div>
                    </div>
                    <div className="nb-card p-5 bg-[#ECFDF5]">
                      <div className="text-xs font-extrabold uppercase tracking-wide text-[#065F46]">
                        Correct Responses
                      </div>
                      <div className="mt-2 text-3xl font-extrabold text-[#059669]">
                        {catchSession.verifiedCount}
                      </div>
                    </div>
                    <div className="nb-card p-5 bg-[#FEF2F2]">
                      <div className="text-xs font-extrabold uppercase tracking-wide text-[#991B1B]">
                        Unreliable Responses
                      </div>
                      <div className="mt-2 text-3xl font-extrabold text-[#DC2626]">
                        {catchSession.inconsistentCount}
                      </div>
                    </div>
                    <div className="nb-card p-5 bg-[#FFFBEB]">
                      <div className="text-xs font-extrabold uppercase tracking-wide text-[#92400E]">
                        Human Review Required
                      </div>
                      <div className="mt-2 text-3xl font-extrabold text-[#D97706]">
                        {catchSession.humanReviewCount}
                      </div>
                      <div className="mt-1 text-[11px] font-bold text-[#92400E]">
                        Excluded from failure count
                      </div>
                    </div>
                  </div>

                  {/* Breakdown Table */}
                  <div className="nb-card overflow-hidden">
                    <div className="border-b-2 border-[#111827] bg-[#EFECE4] px-6 py-4 flex items-center justify-between gap-2">
                      <h3 className="text-sm font-extrabold text-[#111827]">
                        5-Test Results Breakdown ({catchSession.modelName})
                      </h3>
                      <DataSourceBadge source={catchSession.dataSource} />
                    </div>
                    <div className="divide-y-2 divide-[#111827]/15">
                      {catchSession.results.map((r, i) => (
                        <div
                          key={r.id}
                          className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="space-y-1 max-w-2xl">
                            <div className="text-xs font-mono font-bold text-[#4B5563]">
                              Run #{i + 1} · {r.domainName} · {r.latencyMs}ms ·{' '}
                              {r.verificationMethod === 'DIRECT_GROUND_TRUTH'
                                ? 'Direct Ground Truth'
                                : r.verificationMethod === 'VARIATION_CONSISTENCY'
                                  ? 'Variation Consistency'
                                  : r.matchingStatus.replace(/_/g, ' ')}
                            </div>
                            <div className="text-sm font-bold text-[#111827]">
                              {r.originalQuestion}
                            </div>
                            <div className="text-xs font-medium text-[#4B5563]">
                              Model Output:{' '}
                              <span className="font-bold text-[#111827]">{r.modelAnswer}</span>
                            </div>
                            {r.groundTruthAnswer && (
                              <div className="text-xs font-medium text-[#065F46]">
                                Ground Truth:{' '}
                                <span className="font-bold">{r.groundTruthAnswer}</span>
                              </div>
                            )}
                            {r.failureReason && (
                              <div className="text-xs font-bold text-[#991B1B]">
                                Failure Reason: {r.failureReason}
                              </div>
                            )}
                          </div>
                          <OutcomeBadge outcome={r.outcome} />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </main>

      {/* Human Review Required Popup */}
      {humanReviewPopupOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#111827]/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="human-review-modal-title"
        >
          <div className="nb-card-lg max-w-md w-full bg-[#FFFBEB] p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="nb-badge inline-flex items-center justify-center h-9 w-9 bg-[#FDE68A] text-[#92400E] shrink-0">
                  <AlertTriangle className="h-5 w-5 stroke-[2.5]" />
                </span>
                <div>
                  <h3
                    id="human-review-modal-title"
                    className="text-base font-extrabold text-[#111827]"
                  >
                    Human Intervention Required
                  </h3>
                  {humanReviewPopupCount > 1 && (
                    <p className="text-xs font-bold text-[#92400E]">
                      {humanReviewPopupCount} runs flagged for review
                    </p>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setHumanReviewPopupOpen(false)}
                aria-label="Close popup"
                className="text-[#4B5563] hover:text-[#111827] cursor-pointer p-1"
              >
                <X className="h-5 w-5 stroke-[2.5]" />
              </button>
            </div>

            <p className="text-sm font-bold text-[#374151] leading-relaxed">
              Responses are consistent, but no verified ground truth is available. Human
              intervention is required to confirm factual correctness.
            </p>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setHumanReviewPopupOpen(false)}
                className="nb-btn bg-[#FACC15] px-4 py-2 text-xs text-[#111827] hover:bg-[#EAB308]"
              >
                Understood
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
