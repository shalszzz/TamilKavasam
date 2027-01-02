import React, { useMemo, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Cpu,
  Filter,
  Loader2,
  Play,
  Search,
  XCircle,
} from 'lucide-react';
import { AVAILABLE_DOMAINS, AVAILABLE_MODELS } from '../../data/mockDatabase';
import {
  ENTERPRISE_FACTUAL_STEPS,
  runEnterpriseFactualTest,
} from '../../services/testingEngine';
import { DomainId, FactualTestRun, LLMId } from '../../types';
import { DataSourceBadge } from '../common/StatusBadge';

interface FactualTestingViewProps {
  latestRun: FactualTestRun | null;
  onRunComplete: (run: FactualTestRun) => void;
}

export const FactualTestingView: React.FC<FactualTestingViewProps> = ({
  latestRun,
  onRunComplete,
}) => {
  const [selectedModel, setSelectedModel] = useState<LLMId>(
    latestRun?.modelId ?? 'chatgpt'
  );
  const [selectedDomain, setSelectedDomain] = useState<DomainId>(
    latestRun?.domainId ?? 'kinship'
  );
  const [isRunning, setIsRunning] = useState(false);
  const [pipelineStep, setPipelineStep] = useState(-1);
  const [runError, setRunError] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState<'all' | 'verified' | 'failed'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const handleStartTesting = async () => {
    if (isRunning) return;
    setIsRunning(true);
    setRunError(null);
    setPipelineStep(0);

    try {
      const run = await runEnterpriseFactualTest({
        modelId: selectedModel,
        domainId: selectedDomain,
        onStepProgress: (step) => setPipelineStep(step),
      });

      onRunComplete(run);
    } catch (err) {
      setRunError(err instanceof Error ? err.message : 'Failed to run factual benchmark.');
    } finally {
      setIsRunning(false);
      setPipelineStep(-1);
    }
  };

  const filteredResults = useMemo(() => {
    if (!latestRun) return [];
    return latestRun.results.filter((r) => {
      const matchesStatus =
        filterStatus === 'all'
          ? true
          : filterStatus === 'verified'
            ? r.matched
            : !r.matched;
      const matchesSearch =
        !searchQuery.trim() ||
        r.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
        r.groundTruthAnswer.toLowerCase().includes(searchQuery.toLowerCase()) ||
        r.modelResponse.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesStatus && matchesSearch;
    });
  }, [latestRun, filterStatus, searchQuery]);

  return (
    <div className="space-y-6">
      {/* Step 1: Model & Domain Configuration */}
      <section className="rounded-2xl border border-slate-800 bg-[#0B101E] p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wider text-violet-400">
              Step 1 · Model &amp; Domain Configuration
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Evaluate an LLM against 100 slightly ambiguous benchmark questions with ground-truth
              answers.
            </p>
          </div>
          <button
            onClick={handleStartTesting}
            disabled={isRunning}
            className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-violet-500 disabled:opacity-50 transition cursor-pointer"
          >
            {isRunning ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Auditing 100 Questions...
              </>
            ) : (
              <>
                <Play className="h-4 w-4" />
                Start Testing (100 Questions)
              </>
            )}
          </button>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-2">
              Select Target LLM
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              {AVAILABLE_MODELS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setSelectedModel(m.id)}
                  className={`rounded-xl border p-3 text-left transition cursor-pointer ${
                    selectedModel === m.id
                      ? 'border-violet-500 bg-violet-500/10'
                      : 'border-slate-800 bg-[#060913] hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-white">{m.name}</span>
                    <Cpu className="h-3.5 w-3.5 text-violet-400" />
                  </div>
                  <div className="mt-1 text-[11px] font-mono text-slate-400">
                    {m.provider} · {m.parameters}
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-400 mb-2">
              Select Benchmark Domain (100 Questions Each)
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {AVAILABLE_DOMAINS.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setSelectedDomain(d.id)}
                  className={`rounded-xl border px-3.5 py-2.5 text-left transition cursor-pointer ${
                    selectedDomain === d.id
                      ? 'border-blue-500 bg-blue-500/10'
                      : 'border-slate-800 bg-[#060913] hover:border-slate-700'
                  }`}
                >
                  <div className="text-xs font-semibold text-white">{d.name}</div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    Ambiguity: {d.ambiguityLevel} · 100 Qs
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Step 2: Animated 5-Step Batch Process */}
      {(isRunning || pipelineStep >= 0) && (
        <section className="rounded-2xl border border-violet-500/30 bg-[#0B101E] p-6">
          <div className="flex items-center gap-2 mb-4">
            <Activity className="h-4 w-4 text-violet-400 animate-pulse" />
            <h3 className="text-sm font-semibold uppercase tracking-wider text-violet-400">
              Step 2 · Factual Reliability Batch Pipeline
            </h3>
          </div>
          <div className="grid gap-2.5 sm:grid-cols-5">
            {ENTERPRISE_FACTUAL_STEPS.map((label, idx) => {
              const done = idx < pipelineStep;
              const active = idx === pipelineStep;
              return (
                <div
                  key={label}
                  className={`rounded-xl border p-3 text-xs transition ${
                    done
                      ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                      : active
                        ? 'border-violet-500/50 bg-violet-500/15 text-white'
                        : 'border-slate-800 bg-[#060913] text-slate-500'
                  }`}
                >
                  <div className="flex items-center gap-2 mb-1.5">
                    {done ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                    ) : active ? (
                      <Loader2 className="h-4 w-4 text-violet-400 animate-spin shrink-0" />
                    ) : (
                      <span className="h-4 w-4 rounded-full border border-slate-700 flex items-center justify-center text-[10px]">
                        {idx + 1}
                      </span>
                    )}
                    <span className="font-mono font-semibold">Stage {idx + 1}</span>
                  </div>
                  <p className="leading-snug">{label}</p>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Results Interface */}
      {runError && (
        <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-300">
          <strong className="font-semibold text-red-200">Inference Error:</strong> {runError}
        </div>
      )}

      {latestRun && !isRunning && (
        <section className="space-y-4">
          {/* Summary KPI Strip */}
          <div className="grid gap-4 sm:grid-cols-4">
            <div className="rounded-xl border border-slate-800 bg-[#0B101E] p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-slate-400">Factual Accuracy</span>
                <DataSourceBadge source={latestRun.dataSource} />
              </div>
              <div className="mt-1 text-3xl font-bold text-blue-400">
                {latestRun.accuracyPercent}%
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                {latestRun.modelName} · {latestRun.domainName} · {latestRun.durationMs}ms
              </div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-[#0B101E] p-4">
              <div className="text-xs text-slate-400">Total Questions</div>
              <div className="mt-1 text-3xl font-bold text-white">
                {latestRun.totalQuestions}
              </div>
            </div>
            <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-4">
              <div className="text-xs text-emerald-300">Verified Answers</div>
              <div className="mt-1 text-3xl font-bold text-emerald-400">
                {latestRun.verifiedCount}
              </div>
            </div>
            <div className="rounded-xl border border-red-500/25 bg-red-500/5 p-4">
              <div className="text-xs text-red-300">Failed / Mismatches</div>
              <div className="mt-1 text-3xl font-bold text-red-400">
                {latestRun.failedCount}
              </div>
            </div>
          </div>

          {/* Filter & Search Bar */}
          <div className="rounded-2xl border border-slate-800 bg-[#0B101E] overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 px-6 py-4">
              <div className="flex items-center gap-2">
                <Filter className="h-4 w-4 text-slate-400" />
                <button
                  onClick={() => setFilterStatus('all')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer ${
                    filterStatus === 'all'
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-900 text-slate-400 hover:text-white'
                  }`}
                >
                  All ({latestRun.totalQuestions})
                </button>
                <button
                  onClick={() => setFilterStatus('verified')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer ${
                    filterStatus === 'verified'
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-900 text-emerald-400 hover:bg-emerald-500/10'
                  }`}
                >
                  Verified ({latestRun.verifiedCount})
                </button>
                <button
                  onClick={() => setFilterStatus('failed')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer ${
                    filterStatus === 'failed'
                      ? 'bg-red-600 text-white'
                      : 'bg-slate-900 text-red-400 hover:bg-red-500/10'
                  }`}
                >
                  Failed ({latestRun.failedCount})
                </button>
              </div>

              <div className="relative w-full sm:w-72">
                <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-500" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter questions or answers..."
                  className="w-full rounded-lg border border-slate-700 bg-[#060913] pl-9 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>

            {/* 100-Question Structured Table */}
            <div className="max-h-[540px] overflow-y-auto">
              <table className="w-full text-left border-collapse">
                <thead className="sticky top-0 bg-[#060913] border-b border-slate-800 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="px-4 py-3 w-12">#</th>
                    <th className="px-4 py-3">Question</th>
                    <th className="px-4 py-3">Model Response</th>
                    <th className="px-4 py-3">Ground-Truth Answer</th>
                    <th className="px-4 py-3 w-32 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70 text-xs">
                  {filteredResults.map((row) => (
                    <tr
                      key={row.id}
                      className={
                        row.matched
                          ? 'bg-emerald-500/[0.03] hover:bg-emerald-500/[0.07]'
                          : 'bg-red-500/[0.06] hover:bg-red-500/[0.11]'
                      }
                    >
                      <td className="px-4 py-3 font-mono text-slate-500">{row.index}</td>
                      <td className="px-4 py-3 text-slate-200 max-w-xs">
                        <div className="font-medium">{row.question}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {row.ambiguityNote}
                        </div>
                      </td>
                      <td
                        className={`px-4 py-3 max-w-xs ${
                          row.matched ? 'text-emerald-300' : 'text-red-300 font-medium'
                        }`}
                      >
                        {row.modelResponse}
                      </td>
                      <td className="px-4 py-3 text-slate-300 font-medium">
                        {row.groundTruthAnswer}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {row.matched ? (
                          <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/30 bg-emerald-500/15 px-2 py-0.5 font-semibold text-emerald-400">
                            <CheckCircle2 className="h-3 w-3" /> VERIFIED
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-md border border-red-500/30 bg-red-500/15 px-2 py-0.5 font-semibold text-red-400">
                            <XCircle className="h-3 w-3" /> MISMATCH
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}
    </div>
  );
};
