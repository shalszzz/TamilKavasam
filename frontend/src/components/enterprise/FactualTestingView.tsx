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
      <section className="nb-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
          <div>
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#7C3AED]">
              Step 1 · Model &amp; Domain Configuration
            </h2>
            <p className="text-xs font-medium text-[#4B5563] mt-1">
              Evaluate an LLM against 100 slightly ambiguous benchmark questions with ground-truth
              answers.
            </p>
          </div>
          <button
            onClick={handleStartTesting}
            disabled={isRunning}
            className="nb-btn inline-flex items-center gap-2 bg-[#7C3AED] px-5 py-2.5 text-sm text-white hover:bg-[#6D28D9]"
          >
            {isRunning ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Auditing 100 Questions...
              </>
            ) : (
              <>
                <Play className="h-4 w-4 stroke-[2.5]" />
                Start Testing (100 Questions)
              </>
            )}
          </button>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="block text-xs font-extrabold uppercase tracking-wide text-[#4B5563] mb-2">
              Select Target LLM
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              {AVAILABLE_MODELS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setSelectedModel(m.id)}
                  className={`rounded-lg border-2 border-[#111827] p-3 text-left transition cursor-pointer ${
                    selectedModel === m.id
                      ? 'bg-[#EDE9FE] shadow-[3px_3px_0px_#111827]'
                      : 'bg-[#F7F5F0] hover:bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-[#111827]">{m.name}</span>
                    <Cpu className="h-3.5 w-3.5 text-[#7C3AED] stroke-[2.5]" />
                  </div>
                  <div className="mt-1 text-[11px] font-mono font-bold text-[#4B5563]">
                    {m.provider} · {m.parameters}
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-extrabold uppercase tracking-wide text-[#4B5563] mb-2">
              Select Benchmark Domain (100 Questions Each)
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {AVAILABLE_DOMAINS.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setSelectedDomain(d.id)}
                  className={`rounded-lg border-2 border-[#111827] px-3.5 py-2.5 text-left transition cursor-pointer ${
                    selectedDomain === d.id
                      ? 'bg-[#FACC15] shadow-[3px_3px_0px_#111827]'
                      : 'bg-[#F7F5F0] hover:bg-white'
                  }`}
                >
                  <div className="text-xs font-extrabold text-[#111827]">{d.name}</div>
                  <div className="text-[11px] font-bold text-[#4B5563] mt-0.5">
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
        <section className="nb-card p-6 bg-[#EDE9FE]">
          <div className="flex items-center gap-2 mb-4">
            <Activity className="h-4 w-4 text-[#5B21B6] animate-pulse stroke-[2.5]" />
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#5B21B6]">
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
                  className={`rounded-lg border-2 border-[#111827] p-3 text-xs font-bold transition ${
                    done
                      ? 'bg-[#A7F3D0] text-[#065F46]'
                      : active
                        ? 'bg-[#FACC15] text-[#111827] shadow-[3px_3px_0px_#111827]'
                        : 'bg-white text-[#6B7280]'
                  }`}
                >
                  <div className="flex items-center gap-2 mb-1.5">
                    {done ? (
                      <CheckCircle2 className="h-4 w-4 text-[#065F46] shrink-0 stroke-[2.5]" />
                    ) : active ? (
                      <Loader2 className="h-4 w-4 text-[#111827] animate-spin shrink-0" />
                    ) : (
                      <span className="h-4 w-4 rounded-full border-2 border-[#111827] flex items-center justify-center text-[10px] font-extrabold">
                        {idx + 1}
                      </span>
                    )}
                    <span className="font-mono font-extrabold">Stage {idx + 1}</span>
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
<<<<<<< HEAD
        <div className="rounded-xl border-2 border-[#DC2626] bg-[#FEF2F2] p-4 text-sm text-[#991B1B]">
          <strong className="font-bold">Inference Error:</strong> {runError}
=======
        <div className="nb-card bg-[#FECACA] p-4 text-sm font-medium text-[#991B1B]">
          <strong className="font-extrabold text-[#111827]">Inference Error:</strong> {runError}
>>>>>>> 43e282a0e6e8d6d68eeec920a7e6794be07657d0
        </div>
      )}

      {latestRun && !isRunning && (
        <section className="space-y-4">
          {/* Summary KPI Strip */}
          <div className="grid gap-4 sm:grid-cols-4">
            <div className="nb-card p-4 bg-[#EFF6FF]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold uppercase tracking-wide text-[#1E40AF]">
                  Factual Accuracy
                </span>
                <DataSourceBadge source={latestRun.dataSource} />
              </div>
              <div className="mt-1 text-3xl font-extrabold text-[#2563EB]">
                {latestRun.accuracyPercent}%
              </div>
              <div className="text-[11px] font-bold text-[#4B5563] mt-1">
                {latestRun.modelName} · {latestRun.domainName} · {latestRun.durationMs}ms
              </div>
            </div>
            <div className="nb-card p-4">
              <div className="text-xs font-extrabold uppercase tracking-wide text-[#4B5563]">
                Total Questions
              </div>
              <div className="mt-1 text-3xl font-extrabold text-[#111827]">
                {latestRun.totalQuestions}
              </div>
            </div>
            <div className="nb-card p-4 bg-[#ECFDF5]">
              <div className="text-xs font-extrabold uppercase tracking-wide text-[#065F46]">
                Verified Answers
              </div>
              <div className="mt-1 text-3xl font-extrabold text-[#059669]">
                {latestRun.verifiedCount}
              </div>
            </div>
            <div className="nb-card p-4 bg-[#FEF2F2]">
              <div className="text-xs font-extrabold uppercase tracking-wide text-[#991B1B]">
                Failed / Mismatches
              </div>
              <div className="mt-1 text-3xl font-extrabold text-[#DC2626]">
                {latestRun.failedCount}
              </div>
            </div>
          </div>

          {/* Filter & Search Bar */}
          <div className="nb-card overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-[#111827] bg-[#EFECE4] px-6 py-4">
              <div className="flex items-center gap-2">
                <Filter className="h-4 w-4 text-[#111827] stroke-[2.5]" />
                <button
                  onClick={() => setFilterStatus('all')}
                  className={`rounded-lg border-2 border-[#111827] px-3 py-1.5 text-xs font-bold cursor-pointer ${
                    filterStatus === 'all'
                      ? 'bg-[#2563EB] text-white shadow-[2px_2px_0px_#111827]'
                      : 'bg-white text-[#111827] hover:bg-[#F7F5F0]'
                  }`}
                >
                  All ({latestRun.totalQuestions})
                </button>
                <button
                  onClick={() => setFilterStatus('verified')}
                  className={`rounded-lg border-2 border-[#111827] px-3 py-1.5 text-xs font-bold cursor-pointer ${
                    filterStatus === 'verified'
                      ? 'bg-[#059669] text-white shadow-[2px_2px_0px_#111827]'
                      : 'bg-white text-[#065F46] hover:bg-[#ECFDF5]'
                  }`}
                >
                  Verified ({latestRun.verifiedCount})
                </button>
                <button
                  onClick={() => setFilterStatus('failed')}
                  className={`rounded-lg border-2 border-[#111827] px-3 py-1.5 text-xs font-bold cursor-pointer ${
                    filterStatus === 'failed'
                      ? 'bg-[#DC2626] text-white shadow-[2px_2px_0px_#111827]'
                      : 'bg-white text-[#991B1B] hover:bg-[#FEF2F2]'
                  }`}
                >
                  Failed ({latestRun.failedCount})
                </button>
              </div>

              <div className="relative w-full sm:w-72">
                <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-[#4B5563]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter questions or answers..."
                  className="nb-input w-full pl-9 pr-3 py-1.5 text-xs font-medium"
                />
              </div>
            </div>

            {/* 100-Question Structured Table */}
            <div className="max-h-[540px] overflow-y-auto">
              <table className="w-full text-left border-collapse">
                <thead className="sticky top-0 bg-[#111827] text-[11px] font-extrabold uppercase tracking-wider text-white">
                  <tr>
                    <th className="px-4 py-3 w-12">#</th>
                    <th className="px-4 py-3">Question</th>
                    <th className="px-4 py-3">Model Response</th>
                    <th className="px-4 py-3">Ground-Truth Answer</th>
                    <th className="px-4 py-3 w-32 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y-2 divide-[#111827]/15 text-xs">
                  {filteredResults.map((row) => (
                    <tr
                      key={row.id}
                      className={
                        row.matched
                          ? 'bg-[#ECFDF5]/60 hover:bg-[#ECFDF5]'
                          : 'bg-[#FEF2F2]/80 hover:bg-[#FEF2F2]'
                      }
                    >
                      <td className="px-4 py-3 font-mono font-bold text-[#4B5563]">{row.index}</td>
                      <td className="px-4 py-3 text-[#111827] max-w-xs">
                        <div className="font-bold">{row.question}</div>
                        <div className="text-[11px] font-medium text-[#4B5563] mt-0.5">
                          {row.ambiguityNote}
                        </div>
                      </td>
                      <td
                        className={`px-4 py-3 max-w-xs font-bold ${
                          row.matched ? 'text-[#065F46]' : 'text-[#991B1B]'
                        }`}
                      >
                        {row.modelResponse}
                      </td>
                      <td className="px-4 py-3 text-[#111827] font-bold">
                        {row.groundTruthAnswer}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {row.matched ? (
                          <span className="inline-flex items-center gap-1 rounded border border-[#111827] bg-[#A7F3D0] px-2 py-0.5 font-extrabold text-[#065F46]">
                            <CheckCircle2 className="h-3 w-3 stroke-[2.5]" /> VERIFIED
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded border border-[#111827] bg-[#FECACA] px-2 py-0.5 font-extrabold text-[#991B1B]">
                            <XCircle className="h-3 w-3 stroke-[2.5]" /> MISMATCH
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
