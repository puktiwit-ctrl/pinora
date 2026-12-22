import React from 'react';

interface PinoraLogoProps {
  compact?: boolean;
}

export const PinoraLogo: React.FC<PinoraLogoProps> = ({ compact = false }) => {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <div className="relative w-9 h-9 shrink-0 flex items-center justify-center">
        <svg viewBox="0 0 40 40" className="w-9 h-9 drop-shadow-[0_4px_10px_rgba(124,58,237,0.35)]" aria-hidden="true">
          <defs>
            <linearGradient id="pinoraStarGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#9B7BFF" />
              <stop offset="55%" stopColor="#7C3AED" />
              <stop offset="100%" stopColor="#5B21B6" />
            </linearGradient>
          </defs>
          <path
            d="M20 4.5C21.8 11.4 25.1 14.8 32.5 16.5C25.1 18.2 21.8 21.6 20 28.5C18.2 21.6 14.9 18.2 7.5 16.5C14.9 14.8 18.2 11.4 20 4.5Z"
            fill="url(#pinoraStarGrad)"
          />
          <path
            d="M15.8 25.2L12.6 34.4C12.3 35.3 13.3 36.1 14.1 35.6L21.5 30.8"
            stroke="url(#pinoraStarGrad)"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
          <circle cx="9.2" cy="9.2" r="2.2" fill="#A78BFA" />
        </svg>
      </div>
      {!compact && (
        <div className="min-w-0">
          <div className="text-[20px] font-extrabold tracking-tight text-[#1E1B2E] leading-none">
            Pinora
          </div>
          <div className="text-[11px] font-medium text-slate-500 mt-1 whitespace-nowrap">
            Save it. Keep it. Find it.
          </div>
        </div>
      )}
    </div>
  );
};
