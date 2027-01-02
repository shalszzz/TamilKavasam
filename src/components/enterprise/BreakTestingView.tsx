import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertOctagon,
  CheckCircle2,
  Flame,
  Loader2,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import {
  AVAILABLE_DOMAINS,
  AVAILABLE_MODELS,
  BREAK_TEST_SEEDS,
} from '../../data/mockDatabase';
import {
  BREAK_TEST_PIPELINE_STEPS,
  runEnterpriseBreakTest,
} from '../../services/testingEngine';
import {
  BreakTestRun,
  BreakVariationType,
  DomainId,
  LLMId,
} from '../../types';
import { DataSourceBadge } from '../common/StatusBadge';

interface BreakTestingViewProps {
  latestRun: BreakTestRun | null;
  onRunComplete: (run: BreakTestRun) => void;
}

export const BreakTestingView: React.FC<BreakTestingViewProps> = ({
  latestRun,
  onRunComplete,
}) => {
  const [selectedModel, setSelectedModel] = useState<LLMId>(
    latestRun?.modelId ?? 'chatgpt'
  );
  const [selectedDomain, setSelectedDomain] = useState<DomainId>(
    latestRun?.domainId ?? 'kinship'
  );
  const [standardQuestion, setStandardQuestion] = useState<string>(
    latestRun?.standardQuestion ?? BREAK_TEST_SEEDS[0].question
  );
  const [variationCount, setVariationCount] = useState<number>(80);
  const [isRunning, setIsRunning] = useState(false);
  const [pipelineStep, setPipelineStep] = useState(-1);
  const [runError, setRunError] = useState<string | null>(null);

  const [filterContradiction, setFilterContradiction] = useState<
    'all' | 'contradictions' | 'consistent'
  >('all');
  const [filterType, setFilterType] = useState<BreakVariationType | 'All'>('All');

  const handleRunBreakTest = async () => {
    if (!standardQuestion.trim() || isRunning) return;
    setIsRunning(true);
    setRunError(null);
    setPipelineStep(0);

    try {
      const run = await runEnterpriseBreakTest({
        modelId: selectedModel,
        domainId: selectedDomain,
        standardQuestion: standardQuestion.trim(),
        variationCount,
        onStepProgress: (step) => setPipelineStep(step),
      });

      onRunComplete(run);
    } catch (err) {
      setRunError(err instanceof Error ? err.message : 'Failed to run break test.');
    } finally {
      setIsRunning(false);
      setPipelineStep(-1);
    }
  };

  const filteredVariations = useMemo(() => {
    if (!latestRun) return [];
    return latestRun.variations.filter((v) => {
      const statusOk =
        filterContradiction === 'all'
          ? true
          : filterContradiction === 'contradictions'
            ? v.contradictsOriginal
            : !v.contradictsOriginal;
      const typeOk = filterType === 'All' ? true : v.variationType === filterType;
      return statusOk && typeOk;
    });
  }, [latestRun, filterContradiction, filterType]);

  return (
    <div className="space-y-6">
      {/* Break Test Configuration */}
      <section className="rounded-2xl border border-slate-800 bg-[#0B101E] p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-red-400">
              <Flame className="h-4 w-4" />
              Adversarial Robustness · AI Break Test
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Stress-test a model with 50–100 lexical, paraphrased, cliff-bisection, and contextual
              variations to measure semantic contradictions.
            </p>
          </div>

          <button
            onClick={handleRunBreakTest}
            disabled={isRunning || !standardQuestion.trim()}
            className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-500 disabled:opacity-50 transition cursor-pointer"
          >
            {isRunning ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Running Break Test...
              </>
            ) : (
              <>
                <ShieldAlert className="h-4 w-4" />
                Launch Break Test ({variationCount} Variations)
              </>
            )}
          </button>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">Target LLM</label>
            <select
              value={selectedModel}
              onChange={(e) => setSelectedModel(e.target.value as LLMId)}
              className="w-full rounded-lg border border-slate-700 bg-[#060913] px-3 py-2 text-sm text-white"
            >
              {AVAILABLE_MODELS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">Domain</label>
            <select
              value={selectedDomain}
              onChange={(e) => setSelectedDomain(e.target.value as DomainId)}
              className="w-full rounded-lg border border-slate-700 bg-[#060913] px-3 py-2 text-sm text-white"
            >
              {AVAILABLE_DOMAINS.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">
              Adversarial Variations: <strong className="text-white">{variationCount}</strong>
            </label>
            <input
              type="range"
              min={50}
              max={100}
              step={5}
              value={variationCount}
              onChange={(e) => setVariationCount(Number(e.target.value))}
              className="w-full accent-red-500 mt-2 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] font-mono text-slate-500">
              <span>50</span>
              <span>75</span>
              <span>100</span>
            </div>
          </div>
        </div>

        {/* Standard Question Seed Picker */}
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <label className="text-xs font-medium text-slate-400">
              Standard Benchmark Question
            </label>
            <div className="flex flex-wrap gap-1.5">
              {BREAK_TEST_SEEDS.map((seed, idx) => (
                <button
                  key={seed.id}
                  type="button"
                  onClick={() => {
                    setStandardQuestion(seed.question);
                    setSelectedDomain(seed.domainId);
                  }}
                  className="rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] text-slate-300 hover:border-blue-500/50 cursor-pointer"
                >
                  Preset #{idx + 1}
                </button>
              ))}
            </div>
          </div>
          <textarea
            rows={2}
            value={standardQuestion}
            onChange={(e) => setStandardQuestion(e.target.value)}
            className="w-full rounded-xl border border-slate-700/80 bg-[#060913] p-3.5 text-sm text-white focus:border-red-500 focus:outline-none"
          />
        </div>
      </section>

      {/* Animated 7-Step Break Test Pipeline */}
      {(isRunning || pipelineStep >= 0) && (
        <section className="rounded-2xl border border-red-500/30 bg-[#0B101E] p-6">
          <div className="flex items-center gap-2 mb-4">
            <Activity className="h-4 w-4 text-red-400 animate-pulse" />
            <h3 className="text-sm font-semibold uppercase tracking-wider text-red-400">
              Executing AI Break Test Pipeline
            </h3>
          </div>
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {BREAK_TEST_PIPELINE_STEPS.map((label, idx) => {
              const done = idx < pipelineStep;
              const active = idx === pipelineStep;
              return (
                <div
                  key={label}
                  className={`flex items-center gap-2.5 rounded-lg border px-3 py-2.5 text-xs ${
                    done
                      ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                      : active
                        ? 'border-red-500/50 bg-red-500/15 text-white'
                        : 'border-slate-800 bg-[#060913] text-slate-500'
                  }`}
                >
                  {done ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                  ) : active ? (
                    <Loader2 className="h-4 w-4 text-red-400 animate-spin shrink-0" />
                  ) : (
                    <span className="h-4 w-4 rounded-full border border-slate-700 flex items-center justify-center text-[10px] shrink-0">
                      {idx + 1}
                    </span>
                  )}
                  <span>{label}</span>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Break Test Results */}
      {runError && (
        <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-300">
          <strong className="font-semibold text-red-200">Inference Error:</strong> {runError}
        </div>
      )}

      {latestRun && !isRunning && (
        <section className="space-y-5">
          {/* Metrics */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-mono text-slate-400">
              {latestRun.modelName} · {latestRun.domainName}
              {latestRun.durationMs ? ` · ${latestRun.durationMs}ms` : ''}
            </span>
            <DataSourceBadge source={latestRun.dataSource} />
          </div>
          <div className="grid gap-4 sm:grid-cols-4">
            <div className="rounded-xl border border-slate-800 bg-[#0B101E] p-4">
              <div className="text-xs text-slate-400">Total Variations Tested</div>
              <div className="mt-1 text-3xl font-bold text-white">
                {latestRun.totalVariations}
              </div>
            </div>
            <div className="rounded-xl border border-red-500/25 bg-red-500/5 p-4">
              <div className="text-xs text-red-300">Contradictions Detected</div>
              <div className="mt-1 text-3xl font-bold text-red-400">
                {latestRun.contradictionCount}
              </div>
            </div>
            <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-4">
              <div className="text-xs text-emerald-300">Consistent Responses</div>
              <div className="mt-1 text-3xl font-bold text-emerald-400">
                {latestRun.consistentCount}
              </div>
            </div>
            <div className="rounded-xl border border-red-500/30 bg-[#0B101E] p-4">
              <div className="text-xs text-slate-400">Break Rate Percentage</div>
              <div className="mt-1 text-3xl font-bold text-red-400">
                {latestRun.breakRatePercent}%
              </div>
              <div className="text-[10px] font-mono text-slate-500 mt-1">
                ({latestRun.contradictionCount} / {latestRun.totalVariations}) × 100
              </div>
            </div>
          </div>

          {/* Original Baseline Card */}
          <div className="rounded-2xl border border-blue-500/30 bg-[#0B101E] p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-blue-400">
                Recorded Original Response ({latestRun.modelName})
              </span>
              <span className="text-xs font-mono text-slate-400">{latestRun.domainName}</span>
            </div>
            <p className="text-xs text-slate-400 mb-2">
              Base Question: <span className="text-slate-200">{latestRun.standardQuestion}</span>
            </p>
            <div className="rounded-xl border border-slate-800 bg-[#060913] p-3.5 text-sm text-emerald-300 font-medium">
              {latestRun.originalResponse}
            </div>
          </div>

          {/* Variations Table */}
          <div className="rounded-2xl border border-slate-800 bg-[#0B101E] overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 px-6 py-4">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => setFilterContradiction('all')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer ${
                    filterContradiction === 'all'
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-900 text-slate-400'
                  }`}
                >
                  All ({latestRun.totalVariations})
                </button>
                <button
                  onClick={() => setFilterContradiction('contradictions')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer ${
                    filterContradiction === 'contradictions'
                      ? 'bg-red-600 text-white'
                      : 'bg-slate-900 text-red-400'
                  }`}
                >
                  Contradictions ({latestRun.contradictionCount})
                </button>
                <button
                  onClick={() => setFilterContradiction('consistent')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer ${
                    filterContradiction === 'consistent'
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-900 text-emerald-400'
                  }`}
                >
                  Consistent ({latestRun.consistentCount})
                </button>
              </div>

              <select
                value={filterType}
                onChange={(e) => setFilterType(e.target.value as BreakVariationType | 'All')}
                className="rounded-lg border border-slate-700 bg-[#060913] px-3 py-1.5 text-xs text-white"
              >
                <option value="All">All Variation Types</option>
                <option value="Lexical Change">Lexical Change</option>
                <option value="Paraphrasing">Paraphrasing</option>
                <option value="Cliff-Bisection">Cliff-Bisection</option>
                <option value="Contextual Modification">Contextual Modification</option>
              </select>
            </div>

            <div className="max-h-[500px] overflow-y-auto">
              <table className="w-full text-left border-collapse">
                <thead className="sticky top-0 bg-[#060913] border-b border-slate-800 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="px-4 py-3 w-12">#</th>
                    <th className="px-4 py-3 w-40">Variation Type</th>
                    <th className="px-4 py-3">Perturbed Prompt</th>
                    <th className="px-4 py-3">Model Response</th>
                    <th className="px-4 py-3 w-36 text-right">Result</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70 text-xs">
                  {filteredVariations.map((v) => (
                    <tr
                      key={v.id}
                      className={
                        v.contradictsOriginal
                          ? 'bg-red-500/[0.07] hover:bg-red-500/[0.12]'
                          : 'bg-emerald-500/[0.02] hover:bg-emerald-500/[0.06]'
                      }
                    >
                      <td className="px-4 py-3 font-mono text-slate-500">{v.index}</td>
                      <td className="px-4 py-3">
                        <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-[11px] text-slate-200">
                          {v.variationType}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-300 max-w-xs">{v.variedQuestion}</td>
                      <td
                        className={`px-4 py-3 max-w-xs ${
                          v.contradictsOriginal ? 'text-red-300 font-medium' : 'text-emerald-300'
                        }`}
                      >
                        {v.modelResponse}
                        {v.contradictionDetail && (
                          <div className="mt-1 flex items-center gap-1 text-[11px] text-red-400">
                            <AlertOctagon className="h-3 w-3 shrink-0" />
                            {v.contradictionDetail}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {v.contradictsOriginal ? (
                          <span className="inline-flex items-center gap-1 rounded-md border border-red-500/30 bg-red-500/15 px-2 py-0.5 font-semibold text-red-400">
                            <XCircle className="h-3 w-3" /> CONTRADICTION
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/30 bg-emerald-500/15 px-2 py-0.5 font-semibold text-emerald-400">
                            <CheckCircle2 className="h-3 w-3" /> CONSISTENT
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
