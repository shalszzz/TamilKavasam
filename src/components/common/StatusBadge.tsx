import React from 'react';
import { AlertTriangle, CheckCircle2, XCircle } from 'lucide-react';
import { TestOutcome } from '../../types';

interface OutcomeBadgeProps {
  outcome: TestOutcome;
  size?: 'sm' | 'md';
}

export const OutcomeBadge: React.FC<OutcomeBadgeProps> = ({ outcome, size = 'md' }) => {
  const sizeCls = size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-3 py-1 text-xs';

  if (outcome === 'VERIFIED') {
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-md border border-emerald-500/30 bg-emerald-500/10 font-semibold tracking-wide text-emerald-400 ${sizeCls}`}
      >
        <CheckCircle2 className="h-3.5 w-3.5" />
        VERIFIED
      </span>
    );
  }

  if (outcome === 'UNRELIABLE') {
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-md border border-red-500/30 bg-red-500/10 font-semibold tracking-wide text-red-400 ${sizeCls}`}
      >
        <XCircle className="h-3.5 w-3.5" />
        UNRELIABLE
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border border-amber-500/30 bg-amber-500/10 font-semibold tracking-wide text-amber-400 ${sizeCls}`}
    >
      <AlertTriangle className="h-3.5 w-3.5" />
      HUMAN REVIEW REQUIRED
    </span>
  );
};
