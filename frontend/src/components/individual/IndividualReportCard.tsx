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
  const headerBg =
    result.outcome === 'VERIFIED'
      ? 'bg-[#ECFDF5]'
      : result.outcome === 'UNRELIABLE'
        ? 'bg-[#FEF2F2]'
        : 'bg-[#FFFBEB]';

  return (
    <div className="nb-card overflow-hidden">
      {/* Report Header */}
      <div
        className={`flex flex-wrap items-center justify-between gap-4 border-b-2 border-[#111827] px-6 py-4 ${headerBg}`}
      >
        <div className="flex items-center gap-3">
          <OutcomeBadge outcome={result.outcome} />
          <DataSourceBadge source={result.dataSource} />
          <span className="text-xs font-mono font-bold text-[#374151]">
            {result.domainName} · {result.latencyMs}ms
          </span>
        </div>
        <div className="flex items-center gap-2 text-xs text-[#111827]">
          <Cpu className="h-3.5 w-3.5 text-[#2563EB] stroke-[2.5]" />
          <span className="font-extrabold">{result.modelName}</span>
          <span className="text-[#9CA3AF] font-bold">|</span>
          <span className="font-mono font-bold text-[#374151]">
            Consistency: {result.consistencyScore}%
          </span>
        </div>
      </div>

      {/* Body */}
      <div className="p-6 space-y-6">
        {/* Original Question */}
        <div>
          <div className="text-xs font-extrabold uppercase tracking-wider text-[#4B5563] mb-1.5">
            Original Question
          </div>
          <p className="text-base font-bold text-[#111827] leading-relaxed">
            {result.originalQuestion}
          </p>
        </div>

        {/* Model Answer vs Ground Truth */}
        <div className="grid gap-4 md:grid-cols-2">
          <div className="nb-inset p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-extrabold uppercase tracking-wider text-[#4B5563]">
                Model-Generated Answer
              </span>
              <span className="text-[11px] font-mono font-bold text-[#1E40AF] bg-[#DBEAFE] border border-[#111827] rounded px-2 py-0.5">
                {result.modelName}
              </span>
            </div>
            <p className="text-sm font-medium text-[#111827] leading-relaxed">{result.modelAnswer}</p>
            <div className="mt-3 pt-2.5 border-t-2 border-[#111827]/15 text-[11px] font-mono font-semibold text-[#4B5563]">
              Normalized: &quot;{result.normalizedAnswer}&quot;
            </div>
          </div>

          <div className="nb-inset p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-extrabold uppercase tracking-wider text-[#4B5563] flex items-center gap-1.5">
                <Database className="h-3.5 w-3.5 text-[#7C3AED] stroke-[2.5]" />
                Ground-Truth Answer
              </span>
              <span
                className={`text-[11px] font-mono font-bold px-2 py-0.5 rounded border border-[#111827] ${
                  result.matchingStatus === 'MISMATCH'
                    ? 'bg-[#FECACA] text-[#991B1B]'
                    : result.matchingStatus === 'NO_GROUND_TRUTH'
                      ? 'bg-[#FDE68A] text-[#92400E]'
                      : 'bg-[#A7F3D0] text-[#065F46]'
                }`}
              >
                {result.matchingStatus.replace(/_/g, ' ')}
              </span>
            </div>
            {result.groundTruthFound && result.groundTruthAnswer ? (
              <p className="text-sm text-[#065F46] font-bold leading-relaxed">
                {result.groundTruthAnswer}
              </p>
            ) : (
              <p className="text-sm text-[#4B5563] font-medium italic">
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
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#4B5563]">
                <GitCompare className="h-3.5 w-3.5 text-[#2563EB] stroke-[2.5]" />
                Generated Cross-LLM Variations ({result.variations.length})
              </div>
              <span className="text-xs font-bold text-[#4B5563]">
                Consistency Score:{' '}
                <strong className="text-[#111827]">{result.consistencyScore}%</strong>
              </span>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              {result.variations.map((v) => (
                <div
                  key={v.id}
                  className={`rounded-lg border-2 border-[#111827] p-3.5 text-xs shadow-[2px_2px_0px_#111827] ${
                    v.consistentWithOriginal ? 'bg-[#ECFDF5]' : 'bg-[#FEF2F2]'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="font-mono font-bold text-[#111827] flex items-center gap-1.5">
                      <Sparkles className="h-3 w-3 text-[#7C3AED] stroke-[2.5]" />
                      {v.generatorLlm}
                    </span>
                    {v.consistentWithOriginal ? (
                      <span className="inline-flex items-center gap-1 text-[#065F46] font-extrabold">
                        <CheckCircle2 className="h-3.5 w-3.5 stroke-[2.5]" /> Consistent
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[#991B1B] font-extrabold">
                        <XCircle className="h-3.5 w-3.5 stroke-[2.5]" /> Divergent
                      </span>
                    )}
                  </div>
                  <p className="text-[#4B5563] font-medium mb-1.5 line-clamp-2">{v.variedQuestion}</p>
                  <p className="text-[#111827] font-bold">{v.modelAnswer}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Consistency Analysis & Explanation */}
        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-lg border-2 border-[#111827] bg-[#EFECE4] p-4">
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#111827]">
                <GitCompare className="h-3.5 w-3.5 text-[#2563EB] stroke-[2.5]" />
                Consistency Analysis
              </div>
              {result.verificationMethod && (
                <span className="text-[10px] font-mono font-bold rounded border border-[#111827] bg-white px-2 py-0.5 text-[#374151]">
                  {result.verificationMethod === 'DIRECT_GROUND_TRUTH'
                    ? 'Direct Matching'
                    : 'Variation Check'}
                </span>
              )}
            </div>
            <p className="text-sm font-medium text-[#374151] leading-relaxed">
              {result.consistencyAnalysis}
            </p>
          </div>

          <div
            className={`rounded-lg border-2 border-[#111827] p-4 ${
              result.outcome === 'UNRELIABLE'
                ? 'bg-[#FEF2F2]'
                : result.outcome === 'HUMAN_REVIEW_REQUIRED'
                  ? 'bg-[#FFFBEB]'
                  : 'bg-[#EFECE4]'
            }`}
          >
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#111827] mb-1.5">
              {result.outcome === 'HUMAN_REVIEW_REQUIRED' ? (
                <AlertTriangle className="h-3.5 w-3.5 text-[#92400E] stroke-[2.5]" />
              ) : result.outcome === 'UNRELIABLE' ? (
                <XCircle className="h-3.5 w-3.5 text-[#991B1B] stroke-[2.5]" />
              ) : (
                <FileText className="h-3.5 w-3.5 text-[#2563EB] stroke-[2.5]" />
              )}
              {result.outcome === 'UNRELIABLE' ? 'Failure Reason & Explanation' : 'Explanation of Result'}
            </div>
            {result.failureReason && (
              <p className="text-xs font-extrabold text-[#991B1B] mb-1.5">
                {result.failureReason}
              </p>
            )}
            <p className="text-sm font-medium text-[#374151] leading-relaxed">
              {result.explanation}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
