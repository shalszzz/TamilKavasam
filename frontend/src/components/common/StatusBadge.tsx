import React from 'react';
import { AlertTriangle, CheckCircle2, XCircle } from 'lucide-react';
import { DataSourceMode, TestOutcome } from '../../types';

interface OutcomeBadgeProps {
  outcome: TestOutcome;
  size?: 'sm' | 'md';
}

export const OutcomeBadge: React.FC<OutcomeBadgeProps> = ({ outcome, size = 'md' }) => {
  const sizeCls = size === 'sm' ? 'px-2.5 py-0.5 text-xs' : 'px-3 py-1 text-xs';

  if (outcome === 'VERIFIED') {
    return (
      <span
        className={`nb-badge inline-flex items-center gap-1.5 bg-[#A7F3D0] tracking-wide text-[#065F46] ${sizeCls}`}
      >
        <CheckCircle2 className="h-3.5 w-3.5 stroke-[2.5]" />
        VERIFIED
      </span>
    );
  }

  if (outcome === 'UNRELIABLE') {
    return (
      <span
        className={`nb-badge inline-flex items-center gap-1.5 bg-[#FECACA] tracking-wide text-[#991B1B] ${sizeCls}`}
      >
        <XCircle className="h-3.5 w-3.5 stroke-[2.5]" />
        UNRELIABLE
      </span>
    );
  }

  return (
    <span
      className={`nb-badge inline-flex items-center gap-1.5 bg-[#FDE68A] tracking-wide text-[#92400E] ${sizeCls}`}
    >
      <AlertTriangle className="h-3.5 w-3.5 stroke-[2.5]" />
      HUMAN REVIEW REQUIRED
    </span>
  );
};

export const DataSourceBadge: React.FC<{ source?: DataSourceMode }> = ({ source }) => {
  if (source === 'live-ollama') {
    return (
      <span className="inline-flex items-center gap-1 rounded border border-[#111827] bg-[#D1FAE5] px-2 py-0.5 text-[10px] font-mono font-bold uppercase tracking-wider text-[#065F46]">
        LIVE OLLAMA
      </span>
    );
  }
  if (source === 'live-gemini') {
    return (
      <span className="inline-flex items-center gap-1 rounded border border-[#111827] bg-[#EDE9FE] px-2 py-0.5 text-[10px] font-mono font-bold uppercase tracking-wider text-[#5B21B6]">
        GEMINI API
      </span>
    );
  }
  if (source === 'demo-seed') {
    return (
      <span className="inline-flex items-center gap-1 rounded border border-[#111827] bg-[#FEF3C7] px-2 py-0.5 text-[10px] font-mono font-bold uppercase tracking-wider text-[#92400E]">
        DEMO DATA
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded border border-[#111827] bg-[#E5E7EB] px-2 py-0.5 text-[10px] font-mono font-bold uppercase tracking-wider text-[#374151]">
      SIMULATED
    </span>
  );
};
