import React from 'react';

interface BrandLogoProps {
  compact?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ compact = false }) => {
  return (
    <div className="flex items-center gap-3 select-none">
      <div className="flex h-10 w-10 items-center justify-center rounded-lg border-2 border-[#111827] bg-[#FACC15] text-[#111827] shadow-[3px_3px_0px_#111827]">
        {/* Custom Neobrutalist "Break The Machine" Fractured AI Core SVG */}
        <svg
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="h-6 w-6"
          aria-hidden="true"
        >
          {/* Chip Pins */}
          <path
            d="M9 2V4.5M15 2V4.5M9 19.5V22M15 19.5V22M2 9H4.5M2 15H4.5M19.5 9H22M19.5 15H22"
            stroke="#111827"
            strokeWidth="2.2"
            strokeLinecap="square"
          />
          {/* Machine / AI Core Frame */}
          <rect
            x="5"
            y="5"
            width="14"
            height="14"
            rx="1.5"
            fill="#FFFFFF"
            stroke="#111827"
            strokeWidth="2.2"
          />
          {/* Adversarial Fracture / Break Bolt */}
          <path
            d="M13.5 5.5L9.5 12H13L10.5 18.5"
            stroke="#DC2626"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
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
