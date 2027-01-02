import React from 'react';
import { ShieldAlert } from 'lucide-react';

interface BrandLogoProps {
  compact?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ compact = false }) => {
  return (
    <div className="flex items-center gap-3 select-none">
      <div className="flex h-10 w-10 items-center justify-center rounded-lg border-2 border-[#111827] bg-[#FACC15] text-[#111827] shadow-[3px_3px_0px_#111827]">
        <ShieldAlert className="h-5 w-5 stroke-[2.5]" />
      </div>
      {!compact && (
        <div className="flex flex-col">
          <span className="text-sm font-extrabold tracking-wider text-[#111827] uppercase leading-tight">
            Break The Machine
          </span>
          <span className="text-[11px] font-bold tracking-wide text-[#4B5563] uppercase">
            AI Reliability Lab
          </span>
        </div>
      )}
    </div>
  );
};
