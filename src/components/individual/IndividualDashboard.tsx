import React, { useMemo, useState } from 'react';
import {
  Activity,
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
} from 'lucide-react';
import {
  AVAILABLE_DOMAINS,
  AVAILABLE_MODELS,
  INDIVIDUAL_QUESTION_BANK,
} from '../../data/mockDatabase';
import {
  INDIVIDUAL_PIPELINE_STEPS,
  runIndividualReliabilityTest,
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
    modelId: 'chatgpt',
    modelName: 'ChatGPT (GPT-4o)',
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
  const [selectedModel, setSelectedModel] = useState<LLMId>('chatgpt');
  const [selectedDomain, setSelectedDomain] = useState<DomainId>('kinship');
  const [questionSource, setQuestionSource] = useState<'random' | 'custom'>('random');
  const [questionText, setQuestionText] = useState<string>(INDIVIDUAL_QUESTION_BANK[0].question);

  // Step 3 & 4 State
  const [isRunning, setIsRunning] = useState(false);
  const [currentPipelineStep, setCurrentPipelineStep] = useState<number>(-1);
  const [latestResult, setLatestResult] = useState<IndividualTestResult | null>(null);
  const [runError, setRunError] = useState<string | null>(null);
  const [history, setHistory] = useState<IndividualTestResult[]>(INITIAL_SAMPLE_HISTORY);

  // Step 5: 5-Test Catch Rate State
  const [isCatchRunning, setIsCatchRunning] = useState(false);
  const [catchProgress, setCatchProgress] = useState(0);
  const [catchError, setCatchError] = useState<string | null>(null);
  const [catchSession, setCatchSession] = useState<CatchRateSession | null>(null);

  // Random Questions filter
  const [randomFilterDomain, setRandomFilterDomain] = useState<DomainId | 'all'>('all');

  const handleGenerateRandomQuestion = (domainOverride?: DomainId) => {
    const targetDomain = domainOverride ?? selectedDomain;
    const pool = INDIVIDUAL_QUESTION_BANK.filter((q) => q.domainId === targetDomain);
    const candidates = pool.length > 0 ? pool : INDIVIDUAL_QUESTION_BANK;
    const randomItem = candidates[Math.floor(Math.random() * candidates.length)];
    setQuestionSource('random');
    setQuestionText(randomItem.question);
  };

  const handleRunTest = async () => {
    if (!questionText.trim() || isRunning) return;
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
        onStepProgress: (step) => setCurrentPipelineStep(step),
      });

      setLatestResult(res);
      setHistory((prev) => [res, ...prev]);
    } catch (err) {
      setRunError(err instanceof Error ? err.message : 'Failed to run reliability test.');
    } finally {
      setIsRunning(false);
      setCurrentPipelineStep(-1);
    }
  };

  const handleRun5TestCatchRate = async () => {
    if (isCatchRunning) return;
    setIsCatchRunning(true);
    setCatchError(null);
    setCatchProgress(0);

    const pool = INDIVIDUAL_QUESTION_BANK.filter((q) => q.domainId === selectedDomain);
    const fallbackPool = INDIVIDUAL_QUESTION_BANK;
    const results: IndividualTestResult[] = [];

    try {
      for (let i = 0; i < 5; i++) {
        const seed = (pool.length > 0 ? pool : fallbackPool)[
          i % (pool.length > 0 ? pool.length : fallbackPool.length)
        ];
        const res = await runIndividualReliabilityTest({
          modelId: selectedModel,
          domainId: seed.domainId,
          question: seed.question,
          questionSource: 'random',
          fastMode: true,
        });
        results.push(res);
        setCatchProgress(i + 1);
      }

      const unreliableCaught = results.filter((r) => r.outcome === 'UNRELIABLE').length;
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
        catchRatePercent,
        dataSource: selectedModel === 'tinyllama' ? 'live-ollama' : 'simulated',
      });
      setHistory((prev) => [...results, ...prev]);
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
    <div className="min-h-screen bg-[#060913] text-slate-100 flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="w-full lg:w-64 shrink-0 border-b lg:border-b-0 lg:border-r border-slate-800/80 bg-[#0B101E] flex flex-col justify-between">
        <div>
          <div className="px-5 py-5 border-b border-slate-800/80">
            <BrandLogo />
            <div className="mt-3 inline-flex items-center gap-1.5 rounded-md border border-blue-500/25 bg-blue-500/10 px-2.5 py-1 text-[11px] font-semibold text-blue-300">
              INDIVIDUAL WORKSPACE
            </div>
          </div>

          <nav className="p-3 space-y-1 flex lg:flex-col overflow-x-auto gap-1 lg:gap-0">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-blue-600/15 text-blue-400 border border-blue-500/30'
                      : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200 border border-transparent'
                  }`}
                >
                  {item.icon}
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="hidden lg:block p-4 border-t border-slate-800/80">
          <div className="mb-3 px-1">
            <div className="text-sm font-medium text-white truncate">{user.name}</div>
            <div className="text-xs text-slate-400 truncate">{user.email}</div>
          </div>
          <button
            onClick={onLogout}
            className="w-full flex items-center justify-center gap-2 rounded-lg border border-slate-800 bg-[#060913] px-3 py-2 text-xs font-medium text-slate-300 hover:border-red-500/40 hover:text-red-400 transition cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-6 lg:p-8 overflow-y-auto">
        <div className="mx-auto max-w-5xl space-y-6">
          {/* Top Bar */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800/80 pb-4">
            <div>
              <h1 className="text-2xl font-bold text-white">
                {navItems.find((n) => n.id === activeTab)?.label}
              </h1>
              <p className="text-sm text-slate-400">
                Individual LLM Reliability Testing &amp; Hallucination Detection
              </p>
            </div>
            <div className="flex items-center gap-3">
              <div className="rounded-lg border border-slate-800 bg-[#0B101E] px-3 py-1.5 text-xs text-slate-300 flex items-center gap-2">
                <Cpu className="h-3.5 w-3.5 text-blue-400" />
                Active Model:{' '}
                <strong className="text-white">
                  {AVAILABLE_MODELS.find((m) => m.id === selectedModel)?.name}
                </strong>
              </div>
              <button
                onClick={onLogout}
                className="lg:hidden rounded-lg border border-slate-800 px-3 py-1.5 text-xs text-slate-300 hover:text-red-400"
              >
                Sign Out
              </button>
            </div>
          </div>

          {/* TAB: OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-xl border border-slate-800 bg-[#0B101E] p-5">
                  <div className="text-xs font-medium text-slate-400">Total Tests Conducted</div>
                  <div className="mt-2 text-3xl font-bold text-white">{totalTestsCount}</div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-[#0B101E] p-5">
                  <div className="text-xs font-medium text-slate-400">Verified Outputs</div>
                  <div className="mt-2 text-3xl font-bold text-emerald-400">{totalVerified}</div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-[#0B101E] p-5">
                  <div className="text-xs font-medium text-slate-400">Unreliable Caught</div>
                  <div className="mt-2 text-3xl font-bold text-red-400">{totalUnreliable}</div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-[#0B101E] p-5">
                  <div className="text-xs font-medium text-slate-400">Session Catch Rate</div>
                  <div className="mt-2 text-3xl font-bold text-blue-400">{overallCatchRate}%</div>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-800 bg-[#0B101E] p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-semibold text-white">
                    Ready to verify an LLM response?
                  </h2>
                  <p className="text-sm text-slate-400 mt-1">
                    Run the 8-stage reliability pipeline or launch a 5-test Catch Rate evaluation.
                  </p>
                </div>
                <div className="flex gap-3">
                  <button
                    onClick={() => setActiveTab('test-model')}
                    className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-500 transition cursor-pointer"
                  >
                    Test a Model
                  </button>
                  <button
                    onClick={() => setActiveTab('catch-rate')}
                    className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-sm font-semibold text-slate-200 hover:border-blue-500/50 transition cursor-pointer"
                  >
                    Run 5-Test Catch Rate
                  </button>
                </div>
              </div>

              {history[0] && (
                <div>
                  <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-400 mb-3">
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
              <section className="rounded-2xl border border-slate-800 bg-[#0B101E] p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-sm font-semibold uppercase tracking-wider text-blue-400">
                    Step 1 · Model Selection
                  </h2>
                  <span className="text-xs text-slate-400">
                    Selected:{' '}
                    <strong className="text-white">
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
                        className={`text-left rounded-xl border p-4 transition cursor-pointer ${
                          active
                            ? 'border-blue-500 bg-blue-500/10'
                            : 'border-slate-800 bg-[#060913] hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-white">{model.name}</span>
                          <span className="text-[11px] font-mono rounded bg-slate-800 px-2 py-0.5 text-slate-300">
                            {model.parameters}
                          </span>
                        </div>
                        <p className="mt-1.5 text-xs text-slate-400 leading-relaxed">
                          {model.description}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Step 2: Question Input & Domain Selection */}
              <section className="rounded-2xl border border-slate-800 bg-[#0B101E] p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-sm font-semibold uppercase tracking-wider text-blue-400">
                    Step 2 · Question Input &amp; Domain
                  </h2>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleGenerateRandomQuestion()}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium border transition cursor-pointer ${
                        questionSource === 'random'
                          ? 'border-blue-500/40 bg-blue-500/15 text-blue-300'
                          : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      <Shuffle className="h-3.5 w-3.5" />
                      Generate Random Question
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setQuestionSource('custom');
                        setQuestionText('');
                      }}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium border transition cursor-pointer ${
                        questionSource === 'custom'
                          ? 'border-violet-500/40 bg-violet-500/15 text-violet-300'
                          : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      <SlidersHorizontal className="h-3.5 w-3.5" />
                      Enter Custom Question
                    </button>
                  </div>
                </div>

                {/* Domain Selector */}
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-2">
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
                          className={`rounded-lg px-3.5 py-2 text-xs font-medium border transition cursor-pointer ${
                            active
                              ? 'border-blue-500 bg-blue-500/15 text-white'
                              : 'border-slate-800 bg-[#060913] text-slate-400 hover:text-slate-200'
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
                  <label className="block text-xs font-medium text-slate-400 mb-2">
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
                    className="w-full rounded-xl border border-slate-700/80 bg-[#060913] p-4 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    disabled={isRunning || !questionText.trim()}
                    onClick={handleRunTest}
                    className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                  >
                    {isRunning ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Running Pipeline...
                      </>
                    ) : (
                      <>
                        <Play className="h-4 w-4" />
                        Run Reliability Test
                      </>
                    )}
                  </button>
                </div>
              </section>

              {/* Step 3: Animated 8-Step Pipeline */}
              {runError && (
                <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-300">
                  <strong className="font-semibold text-red-200">Inference Error:</strong>{' '}
                  {runError}
                </div>
              )}

              {(isRunning || currentPipelineStep >= 0) && (
                <section className="rounded-2xl border border-blue-500/30 bg-[#0B101E] p-6">
                  <div className="flex items-center gap-2 mb-4">
                    <Activity className="h-4 w-4 text-blue-400 animate-pulse" />
                    <h2 className="text-sm font-semibold uppercase tracking-wider text-blue-400">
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
                          className={`flex items-center gap-3 rounded-lg border px-3.5 py-2.5 text-xs transition ${
                            done
                              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                              : active
                                ? 'border-blue-500/50 bg-blue-500/15 text-white'
                                : 'border-slate-800/80 bg-[#060913] text-slate-500'
                          }`}
                        >
                          {done ? (
                            <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                          ) : active ? (
                            <Loader2 className="h-4 w-4 text-blue-400 animate-spin shrink-0" />
                          ) : (
                            <span className="h-4 w-4 rounded-full border border-slate-700 flex items-center justify-center text-[10px] shrink-0">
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
                  <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-400">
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
                <p className="text-sm text-slate-400">
                  Select any curated question from the platform database to test in the pipeline.
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => setRandomFilterDomain('all')}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium border cursor-pointer ${
                      randomFilterDomain === 'all'
                        ? 'border-blue-500 bg-blue-500/15 text-white'
                        : 'border-slate-800 bg-[#0B101E] text-slate-400'
                    }`}
                  >
                    All Domains
                  </button>
                  {AVAILABLE_DOMAINS.map((d) => (
                    <button
                      key={d.id}
                      onClick={() => setRandomFilterDomain(d.id)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-medium border cursor-pointer ${
                        randomFilterDomain === d.id
                          ? 'border-blue-500 bg-blue-500/15 text-white'
                          : 'border-slate-800 bg-[#0B101E] text-slate-400'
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
                    className="rounded-xl border border-slate-800 bg-[#0B101E] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-mono rounded bg-slate-800 px-2 py-0.5 text-blue-300">
                          {AVAILABLE_DOMAINS.find((d) => d.id === q.domainId)?.name}
                        </span>
                        {q.groundTruthAnswer ? (
                          <span className="text-[11px] font-mono text-emerald-400 flex items-center gap-1">
                            <Database className="h-3 w-3" /> Ground Truth Indexed
                          </span>
                        ) : (
                          <span className="text-[11px] font-mono text-amber-400 flex items-center gap-1">
                            <Sparkles className="h-3 w-3" /> Variation Probe Target
                          </span>
                        )}
                      </div>
                      <p className="text-sm font-medium text-white">{q.question}</p>
                    </div>
                    <button
                      onClick={() => {
                        setSelectedDomain(q.domainId);
                        setQuestionSource('random');
                        setQuestionText(q.question);
                        setActiveTab('test-model');
                      }}
                      className="shrink-0 rounded-lg bg-blue-600/15 border border-blue-500/30 px-4 py-2 text-xs font-semibold text-blue-300 hover:bg-blue-600 hover:text-white transition cursor-pointer"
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
              <div className="rounded-2xl border border-slate-800 bg-[#0B101E] p-6">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <h2 className="text-lg font-bold text-white">
                      5-Run Catch Rate Evaluation
                    </h2>
                    <p className="text-sm text-slate-400 mt-1">
                      Repeats the reliability testing pipeline 5 times on{' '}
                      <strong className="text-slate-200">
                        {AVAILABLE_MODELS.find((m) => m.id === selectedModel)?.name}
                      </strong>{' '}
                      and computes: <code className="text-blue-300">(Unreliable Caught / 5) × 100</code>.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <select
                      value={selectedModel}
                      onChange={(e) => setSelectedModel(e.target.value as LLMId)}
                      className="rounded-lg border border-slate-700 bg-[#060913] px-3 py-2 text-xs text-white"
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
                      className="rounded-lg border border-slate-700 bg-[#060913] px-3 py-2 text-xs text-white"
                    >
                      {AVAILABLE_DOMAINS.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name}
                        </option>
                      ))}
                    </select>

                    <button
                      onClick={handleRun5TestCatchRate}
                      disabled={isCatchRunning}
                      className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-50 cursor-pointer"
                    >
                      {isCatchRunning ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Running Test {catchProgress}/5...
                        </>
                      ) : (
                        <>
                          <Target className="h-4 w-4" />
                          Run 5-Test Batch
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Progress Indicator */}
                {catchError && (
                  <div className="mt-4 rounded-xl border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-300">
                    <strong className="font-semibold text-red-200">Inference Error:</strong>{' '}
                    {catchError}
                  </div>
                )}

                {isCatchRunning && (
                  <div className="mt-6">
                    <div className="flex justify-between text-xs text-slate-400 mb-1.5">
                      <span>Executing 5-round catch rate verification...</span>
                      <span>{catchProgress} / 5 completed</span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-blue-500 transition-all duration-300"
                        style={{ width: `${(catchProgress / 5) * 100}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>

              {catchSession && (
                <div className="space-y-6">
                  {/* Catch Rate Metrics */}
                  <div className="grid gap-4 sm:grid-cols-3">
                    <div className="rounded-xl border border-slate-800 bg-[#0B101E] p-5">
                      <div className="text-xs font-medium text-slate-400">Total Tests Conducted</div>
                      <div className="mt-2 text-3xl font-bold text-white">
                        {catchSession.totalTests}
                      </div>
                    </div>
                    <div className="rounded-xl border border-slate-800 bg-[#0B101E] p-5">
                      <div className="text-xs font-medium text-slate-400">
                        Unreliable Outputs Caught
                      </div>
                      <div className="mt-2 text-3xl font-bold text-red-400">
                        {catchSession.unreliableCaught}
                      </div>
                    </div>
                    <div className="rounded-xl border border-blue-500/30 bg-blue-500/5 p-5">
                      <div className="text-xs font-medium text-blue-300">Catch Rate Percentage</div>
                      <div className="mt-2 text-3xl font-bold text-blue-400">
                        {catchSession.catchRatePercent}%
                      </div>
                      <div className="mt-2 h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                        <div
                          className="h-full bg-red-500"
                          style={{ width: `${catchSession.catchRatePercent}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Breakdown Table */}
                  <div className="rounded-2xl border border-slate-800 bg-[#0B101E] overflow-hidden">
                    <div className="border-b border-slate-800 px-6 py-4 flex items-center justify-between gap-2">
                      <h3 className="text-sm font-semibold text-white">
                        5-Test Results Breakdown ({catchSession.modelName})
                      </h3>
                      <DataSourceBadge source={catchSession.dataSource} />
                    </div>
                    <div className="divide-y divide-slate-800/80">
                      {catchSession.results.map((r, i) => (
                        <div
                          key={r.id}
                          className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="space-y-1 max-w-2xl">
                            <div className="text-xs font-mono text-slate-500">
                              Run #{i + 1} · {r.domainName} · {r.latencyMs}ms · {r.matchingStatus.replace(/_/g, ' ')}
                            </div>
                            <div className="text-sm font-medium text-slate-100">
                              {r.originalQuestion}
                            </div>
                            <div className="text-xs text-slate-400">
                              Model Output: <span className="text-slate-300">{r.modelAnswer}</span>
                            </div>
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
    </div>
  );
};
