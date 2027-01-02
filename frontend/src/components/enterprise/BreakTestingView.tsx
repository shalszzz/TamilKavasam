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
      <section className="nb-card p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#DC2626]">
              <Flame className="h-4 w-4 stroke-[2.5]" />
              Adversarial Robustness · AI Break Test
            </div>
            <p className="text-xs font-medium text-[#4B5563] mt-1">
              Stress-test a model with 50–100 lexical, paraphrased, cliff-bisection, and contextual
              variations to measure semantic contradictions.
            </p>
          </div>

          <button
            onClick={handleRunBreakTest}
            disabled={isRunning || !standardQuestion.trim()}
            className="nb-btn inline-flex items-center gap-2 bg-[#DC2626] px-5 py-2.5 text-sm text-white hover:bg-[#B91C1C]"
          >
            {isRunning ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Running Break Test...
              </>
            ) : (
              <>
                <ShieldAlert className="h-4 w-4 stroke-[2.5]" />
                Launch Break Test ({variationCount} Variations)
              </>
            )}
          </button>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <div>
            <label className="block text-xs font-extrabold uppercase tracking-wide text-[#4B5563] mb-1.5">
              Target LLM
            </label>
            <select
              value={selectedModel}
              onChange={(e) => setSelectedModel(e.target.value as LLMId)}
              className="nb-input w-full px-3 py-2 text-sm font-bold"
            >
              {AVAILABLE_MODELS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-extrabold uppercase tracking-wide text-[#4B5563] mb-1.5">
              Domain
            </label>
            <select
              value={selectedDomain}
              onChange={(e) => setSelectedDomain(e.target.value as DomainId)}
              className="nb-input w-full px-3 py-2 text-sm font-bold"
            >
              {AVAILABLE_DOMAINS.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-extrabold uppercase tracking-wide text-[#4B5563] mb-1.5">
              Adversarial Variations: <strong className="text-[#111827]">{variationCount}</strong>
            </label>
            <input
              type="range"
              min={50}
              max={100}
              step={5}
              value={variationCount}
              onChange={(e) => setVariationCount(Number(e.target.value))}
              className="w-full accent-[#DC2626] mt-2 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] font-mono font-bold text-[#4B5563]">
              <span>50</span>
              <span>75</span>
              <span>100</span>
            </div>
          </div>
        </div>

        {/* Standard Question Seed Picker */}
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <label className="text-xs font-extrabold uppercase tracking-wide text-[#4B5563]">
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
                  className="rounded border-2 border-[#111827] bg-[#EFECE4] px-2.5 py-1 text-[11px] font-bold text-[#111827] hover:bg-[#FACC15] cursor-pointer"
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
            className="nb-input w-full p-3.5 text-sm font-medium"
          />
        </div>
      </section>

      {/* Animated 7-Step Break Test Pipeline */}
      {(isRunning || pipelineStep >= 0) && (
        <section className="nb-card p-6 bg-[#FEF2F2]">
          <div className="flex items-center gap-2 mb-4">
            <Activity className="h-4 w-4 text-[#DC2626] animate-pulse stroke-[2.5]" />
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#991B1B]">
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
                  className={`flex items-center gap-2.5 rounded-lg border-2 border-[#111827] px-3 py-2.5 text-xs font-bold ${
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
            <div className="nb-card p-4">
              <div className="text-xs font-extrabold uppercase tracking-wide text-[#4B5563]">
                Total Variations Tested
              </div>
              <div className="mt-1 text-3xl font-extrabold text-[#111827]">
                {latestRun.totalVariations}
              </div>
            </div>
            <div className="nb-card p-4 bg-[#FEF2F2]">
              <div className="text-xs font-extrabold uppercase tracking-wide text-[#991B1B]">
                Contradictions Detected
              </div>
              <div className="mt-1 text-3xl font-extrabold text-[#DC2626]">
                {latestRun.contradictionCount}
              </div>
            </div>
            <div className="nb-card p-4 bg-[#ECFDF5]">
              <div className="text-xs font-extrabold uppercase tracking-wide text-[#065F46]">
                Consistent Responses
              </div>
              <div className="mt-1 text-3xl font-extrabold text-[#059669]">
                {latestRun.consistentCount}
              </div>
            </div>
            <div className="nb-card p-4 bg-[#FACC15]">
              <div className="text-xs font-extrabold uppercase tracking-wide text-[#111827]">
                Break Rate Percentage
              </div>
              <div className="mt-1 text-3xl font-extrabold text-[#991B1B]">
                {latestRun.breakRatePercent}%
              </div>
              <div className="text-[10px] font-mono font-bold text-[#111827] mt-1">
                ({latestRun.contradictionCount} / {latestRun.totalVariations}) × 100
              </div>
            </div>
          </div>

          {/* Original Baseline Card */}
          <div className="nb-card p-5 bg-[#EFF6FF]">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <span className="text-xs font-extrabold uppercase tracking-wider text-[#1E40AF]">
                Recorded Original Response ({latestRun.modelName})
              </span>
              <span className="nb-badge bg-white px-2.5 py-0.5 text-xs font-mono text-[#111827]">
                {latestRun.domainName}
              </span>
            </div>
            <p className="text-xs font-bold text-[#4B5563] mb-2">
              Base Question: <span className="text-[#111827]">{latestRun.standardQuestion}</span>
            </p>
            <div className="rounded-lg border-2 border-[#111827] bg-white p-3.5 text-sm text-[#065F46] font-bold">
              {latestRun.originalResponse}
            </div>
          </div>

          {/* Variations Table */}
          <div className="nb-card overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#111827] bg-[#EFECE4] px-6 py-4">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => setFilterContradiction('all')}
                  className={`rounded-lg border-2 border-[#111827] px-3 py-1.5 text-xs font-bold cursor-pointer ${
                    filterContradiction === 'all'
                      ? 'bg-[#2563EB] text-white shadow-[2px_2px_0px_#111827]'
                      : 'bg-white text-[#111827]'
                  }`}
                >
                  All ({latestRun.totalVariations})
                </button>
                <button
                  onClick={() => setFilterContradiction('contradictions')}
                  className={`rounded-lg border-2 border-[#111827] px-3 py-1.5 text-xs font-bold cursor-pointer ${
                    filterContradiction === 'contradictions'
                      ? 'bg-[#DC2626] text-white shadow-[2px_2px_0px_#111827]'
                      : 'bg-white text-[#991B1B]'
                  }`}
                >
                  Contradictions ({latestRun.contradictionCount})
                </button>
                <button
                  onClick={() => setFilterContradiction('consistent')}
                  className={`rounded-lg border-2 border-[#111827] px-3 py-1.5 text-xs font-bold cursor-pointer ${
                    filterContradiction === 'consistent'
                      ? 'bg-[#059669] text-white shadow-[2px_2px_0px_#111827]'
                      : 'bg-white text-[#065F46]'
                  }`}
                >
                  Consistent ({latestRun.consistentCount})
                </button>
              </div>

              <select
                value={filterType}
                onChange={(e) => setFilterType(e.target.value as BreakVariationType | 'All')}
                className="nb-input px-3 py-1.5 text-xs font-bold"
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
                <thead className="sticky top-0 bg-[#111827] text-[11px] font-extrabold uppercase tracking-wider text-white">
                  <tr>
                    <th className="px-4 py-3 w-12">#</th>
                    <th className="px-4 py-3 w-40">Variation Type</th>
                    <th className="px-4 py-3">Perturbed Prompt</th>
                    <th className="px-4 py-3">Model Response</th>
                    <th className="px-4 py-3 w-36 text-right">Result</th>
                  </tr>
                </thead>
                <tbody className="divide-y-2 divide-[#111827]/15 text-xs">
                  {filteredVariations.map((v) => (
                    <tr
                      key={v.id}
                      className={
                        v.contradictsOriginal
                          ? 'bg-[#FEF2F2]/80 hover:bg-[#FEF2F2]'
                          : 'bg-[#ECFDF5]/50 hover:bg-[#ECFDF5]'
                      }
                    >
                      <td className="px-4 py-3 font-mono font-bold text-[#4B5563]">{v.index}</td>
                      <td className="px-4 py-3">
                        <span className="rounded border border-[#111827] bg-white px-2 py-0.5 font-mono text-[11px] font-bold text-[#111827]">
                          {v.variationType}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-medium text-[#111827] max-w-xs">
                        {v.variedQuestion}
                      </td>
                      <td
                        className={`px-4 py-3 max-w-xs font-bold ${
                          v.contradictsOriginal ? 'text-[#991B1B]' : 'text-[#065F46]'
                        }`}
                      >
                        {v.modelResponse}
                        {v.contradictionDetail && (
                          <div className="mt-1 flex items-center gap-1 text-[11px] font-bold text-[#DC2626]">
                            <AlertOctagon className="h-3 w-3 shrink-0 stroke-[2.5]" />
                            {v.contradictionDetail}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {v.contradictsOriginal ? (
                          <span className="inline-flex items-center gap-1 rounded border border-[#111827] bg-[#FECACA] px-2 py-0.5 font-extrabold text-[#991B1B]">
                            <XCircle className="h-3 w-3 stroke-[2.5]" /> CONTRADICTION
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded border border-[#111827] bg-[#A7F3D0] px-2 py-0.5 font-extrabold text-[#065F46]">
                            <CheckCircle2 className="h-3 w-3 stroke-[2.5]" /> CONSISTENT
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
