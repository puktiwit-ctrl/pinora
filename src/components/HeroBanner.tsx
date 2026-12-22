import React from 'react';
import { Bookmark, Check, Layers, Plus } from 'lucide-react';
import { PINORA_ASSETS } from '../data/seedData';

interface HeroBannerProps {
  boardCount: number;
  usedStorageMB: number;
  storagePercent: number;
  completedTasks: number;
  totalTasks: number;
  onCreateBoard: () => void;
  onOpenStorageModal: () => void;
}

function formatStorage(mb: number): string {
  if (mb >= 1024) {
    return `${(mb / 1024).toFixed(2)} GB`;
  }
  if (mb >= 10) {
    return `${Math.round(mb)} MB`;
  }
  return `${mb.toFixed(1)} MB`;
}

export const HeroBanner: React.FC<HeroBannerProps> = ({
  boardCount,
  usedStorageMB,
  storagePercent,
  completedTasks,
  totalTasks,
  onCreateBoard,
  onOpenStorageModal,
}) => {
  const clampedPercent = Math.min(100, Math.max(0, Math.round(storagePercent)));
  const radius = 25;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (clampedPercent / 100) * circumference;

  return (
    <section
      aria-label="Workspace overview"
      className="relative rounded-[24px] overflow-hidden shadow-[0_18px_42px_-18px_rgba(91,53,213,0.34)] mb-6 min-h-[192px] flex items-center"
    >
      {/* Background Artwork */}
      <img
        src={PINORA_ASSETS.heroCastle}
        alt="Pinora scenic sakura castle landscape"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover object-center scale-[1.01]"
      />
      {/* Measured Contrast Scrim */}
      <div
        className="absolute inset-0 bg-gradient-to-r from-[#31236E]/80 via-[#4B3A99]/42 to-[#2E205E]/20"
        aria-hidden="true"
      />

      <div className="relative z-10 w-full px-6 sm:px-8 py-6 flex flex-col xl:flex-row xl:items-center justify-between gap-6">
        {/* Welcome Copy + CTA */}
        <div className="max-w-lg">
          <h1 className="text-[28px] sm:text-[34px] font-extrabold text-white tracking-tight leading-tight drop-shadow-xs">
            Welcome back!
          </h1>
          <p className="text-[14.5px] sm:text-[16px] font-medium text-white/92 mt-1">
            เก็บทุกสิ่งที่น่าสนใจ ไว้ในที่เดียว
          </p>
          <button
            type="button"
            onClick={onCreateBoard}
            className="mt-4 inline-flex items-center gap-2 pl-2.5 pr-4 py-2 rounded-full bg-white text-[#5B35D5] text-sm font-semibold shadow-[0_10px_24px_-8px_rgba(30,27,46,0.35)] hover:bg-violet-50 active:scale-[0.99] transition-all whitespace-nowrap"
          >
            <span className="w-5 h-5 rounded-full bg-[#7C3AED] text-white flex items-center justify-center">
              <Plus className="w-3.5 h-3.5 stroke-[2.8]" />
            </span>
            <span>สร้างบอร์ดใหม่</span>
          </button>
        </div>

        {/* Frosted Glass Stats Summary */}
        <div className="glass-stats rounded-[20px] px-4 sm:px-6 py-3.5 grid grid-cols-2 sm:flex sm:items-center gap-4 sm:gap-6 self-start xl:self-auto">
          {/* Boards */}
          <div className="flex flex-col items-start min-w-[66px]">
            <div className="w-8 h-8 rounded-xl bg-violet-100/90 text-[#7C3AED] flex items-center justify-center mb-1.5">
              <Bookmark className="w-4 h-4 fill-[#7C3AED]/20" />
            </div>
            <div className="text-lg font-extrabold text-slate-800 leading-none tabular-nums">
              {boardCount}
            </div>
            <div className="text-[11.5px] font-medium text-slate-500 mt-1">Boards</div>
          </div>

          <div className="hidden sm:block w-px h-12 bg-slate-200/80" aria-hidden="true" />

          {/* Storage Used */}
          <div className="flex flex-col items-start min-w-[76px]">
            <div className="w-8 h-8 rounded-xl bg-indigo-100/90 text-[#6366F1] flex items-center justify-center mb-1.5">
              <Layers className="w-4 h-4" />
            </div>
            <div className="text-lg font-extrabold text-slate-800 leading-none tabular-nums whitespace-nowrap">
              {formatStorage(usedStorageMB)}
            </div>
            <div className="text-[11.5px] font-medium text-slate-500 mt-1">Used</div>
          </div>

          <div className="hidden sm:block w-px h-12 bg-slate-200/80" aria-hidden="true" />

          {/* Completed Tasks */}
          <div className="flex flex-col items-start min-w-[76px]">
            <div className="w-8 h-8 rounded-xl bg-emerald-100/90 text-emerald-600 flex items-center justify-center mb-1.5">
              <Check className="w-4 h-4 stroke-[3]" />
            </div>
            <div className="flex items-baseline gap-0.5 leading-none tabular-nums">
              <span className="text-lg font-extrabold text-slate-800">{completedTasks}</span>
              <span className="text-xs font-semibold text-slate-400">/{totalTasks}</span>
            </div>
            <div className="text-[11.5px] font-medium text-slate-500 mt-1">Completed</div>
          </div>

          <div className="hidden sm:block w-px h-12 bg-slate-200/80" aria-hidden="true" />

          {/* Circular Storage Gauge */}
          <button
            type="button"
            onClick={onOpenStorageModal}
            className="flex flex-col items-center group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 rounded-xl"
            title="ดูรายละเอียดพื้นที่จัดเก็บ"
          >
            <div className="relative w-[62px] h-[62px] flex items-center justify-center">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 64 64" aria-hidden="true">
                <circle
                  cx="32"
                  cy="32"
                  r={radius}
                  fill="none"
                  stroke="#E5E7EB"
                  strokeWidth="5.5"
                />
                <circle
                  cx="32"
                  cy="32"
                  r={radius}
                  fill="none"
                  stroke="#10B981"
                  strokeWidth="5.5"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  className="transition-all duration-300"
                />
              </svg>
              <span className="absolute text-[13px] font-extrabold text-slate-800 tabular-nums group-hover:text-violet-700 transition-colors">
                {clampedPercent}%
              </span>
            </div>
            <span className="text-[11.5px] font-medium text-slate-500 mt-0.5">Storage</span>
          </button>
        </div>
      </div>
    </section>
  );
};
