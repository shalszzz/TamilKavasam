import React from 'react';
import { ShieldAlert } from 'lucide-react';

interface BrandLogoProps {
  compact?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ compact = false }) => {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-blue-500/30 bg-blue-500/10 text-blue-400">
        <ShieldAlert className="h-5 w-5" />
      </div>
      {!compact && (
        <div className="flex flex-col">
          <span className="text-sm font-bold tracking-wider text-slate-100 uppercase">
            Break The Machine
          </span>
          <span className="text-[11px] font-medium tracking-wide text-slate-400">
            AI Reliability Lab
          </span>
        </div>
      )}
    </div>
  );
};
