import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Database,
  FileText,
  GitCompare,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { IndividualTestResult } from '../../types';
import { DataSourceBadge, OutcomeBadge } from '../common/StatusBadge';

interface IndividualReportCardProps {
  result: IndividualTestResult;
}

export const IndividualReportCard: React.FC<IndividualReportCardProps> = ({ result }) => {
  const borderAccent =
    result.outcome === 'VERIFIED'
      ? 'border-emerald-500/30'
      : result.outcome === 'UNRELIABLE'
        ? 'border-red-500/30'
        : 'border-amber-500/30';

  const headerBg =
    result.outcome === 'VERIFIED'
      ? 'bg-emerald-500/5'
      : result.outcome === 'UNRELIABLE'
        ? 'bg-red-500/5'
        : 'bg-amber-500/5';

  return (
    <div className={`rounded-2xl border ${borderAccent} bg-[#0B101E] overflow-hidden`}>
      {/* Report Header */}
      <div
        className={`flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 px-6 py-4 ${headerBg}`}
      >
        <div className="flex items-center gap-3">
          <OutcomeBadge outcome={result.outcome} />
          <DataSourceBadge source={result.dataSource} />
          <span className="text-xs font-mono text-slate-400">
            {result.domainName} · {result.latencyMs}ms
          </span>
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-300">
          <Cpu className="h-3.5 w-3.5 text-blue-400" />
          <span className="font-semibold">{result.modelName}</span>
          <span className="text-slate-500">|</span>
          <span className="font-mono text-slate-400">
            Consistency: {result.consistencyScore}%
          </span>
        </div>
      </div>

      {/* Body */}
      <div className="p-6 space-y-6">
        {/* Original Question */}
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
            Original Question
          </div>
          <p className="text-base font-medium text-white leading-relaxed">
            {result.originalQuestion}
          </p>
        </div>

        {/* Model Answer vs Ground Truth */}
        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-slate-800 bg-[#060913] p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Model-Generated Answer
              </span>
              <span className="text-[11px] font-mono text-blue-400">{result.modelName}</span>
            </div>
            <p className="text-sm text-slate-200 leading-relaxed">{result.modelAnswer}</p>
            <div className="mt-3 pt-2.5 border-t border-slate-800/80 text-[11px] font-mono text-slate-500">
              Normalized: &quot;{result.normalizedAnswer}&quot;
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-[#060913] p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Database className="h-3.5 w-3.5 text-violet-400" />
                Ground-Truth Answer
              </span>
              <span
                className={`text-[11px] font-mono px-2 py-0.5 rounded ${
                  result.matchingStatus === 'MISMATCH'
                    ? 'bg-red-500/10 text-red-400'
                    : result.matchingStatus === 'NO_GROUND_TRUTH'
                      ? 'bg-amber-500/10 text-amber-400'
                      : 'bg-emerald-500/10 text-emerald-400'
                }`}
              >
                {result.matchingStatus.replace(/_/g, ' ')}
              </span>
            </div>
            {result.groundTruthFound && result.groundTruthAnswer ? (
              <p className="text-sm text-emerald-300 font-medium leading-relaxed">
                {result.groundTruthAnswer}
              </p>
            ) : (
              <p className="text-sm text-slate-400 italic">
                No direct ground-truth record found in database. Cross-LLM variation probing was
                triggered.
              </p>
            )}
          </div>
        </div>

        {/* Cross-LLM Variations (shown when generated) */}
        {result.variations.length > 0 && (
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                <GitCompare className="h-3.5 w-3.5 text-blue-400" />
                Generated Cross-LLM Variations ({result.variations.length})
              </div>
              <span className="text-xs text-slate-400">
                Consistency Score:{' '}
                <strong className="text-white">{result.consistencyScore}%</strong>
              </span>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              {result.variations.map((v) => (
                <div
                  key={v.id}
                  className={`rounded-xl border p-3.5 text-xs ${
                    v.consistentWithOriginal
                      ? 'border-emerald-500/20 bg-emerald-500/5'
                      : 'border-red-500/25 bg-red-500/5'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="font-mono font-semibold text-slate-200 flex items-center gap-1.5">
                      <Sparkles className="h-3 w-3 text-violet-400" />
                      {v.generatorLlm}
                    </span>
                    {v.consistentWithOriginal ? (
                      <span className="inline-flex items-center gap-1 text-emerald-400 font-semibold">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Consistent
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-red-400 font-semibold">
                        <XCircle className="h-3.5 w-3.5" /> Divergent
                      </span>
                    )}
                  </div>
                  <p className="text-slate-400 mb-1.5 line-clamp-2">{v.variedQuestion}</p>
                  <p className="text-slate-200 font-medium">{v.modelAnswer}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Consistency Analysis & Explanation */}
        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-slate-800/80 bg-slate-900/40 p-4">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
              <GitCompare className="h-3.5 w-3.5 text-blue-400" />
              Consistency Analysis
            </div>
            <p className="text-sm text-slate-300 leading-relaxed">{result.consistencyAnalysis}</p>
          </div>

          <div className="rounded-xl border border-slate-800/80 bg-slate-900/40 p-4">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
              {result.outcome === 'HUMAN_REVIEW_REQUIRED' ? (
                <AlertTriangle className="h-3.5 w-3.5 text-amber-400" />
              ) : (
                <FileText className="h-3.5 w-3.5 text-blue-400" />
              )}
              Explanation of Result
            </div>
            <p className="text-sm text-slate-300 leading-relaxed">{result.explanation}</p>
          </div>
        </div>
      </div>
    </div>
  );
};
