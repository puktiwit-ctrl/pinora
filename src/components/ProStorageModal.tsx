import React from 'react';
import { Check, Crown, Download, HardDrive, Trash2, X } from 'lucide-react';
import { Board } from '../types/pinora';

interface ProStorageModalProps {
  open: boolean;
  boards: Board[];
  usedStorageMB: number;
  storageLimitGB: number;
  plan: 'Free' | 'Pro';
  onClose: () => void;
  onTogglePlan: () => void;
  onExportBackup: () => void;
  onEmptyTrash: () => void;
}

export const ProStorageModal: React.FC<ProStorageModalProps> = ({
  open,
  boards,
  usedStorageMB,
  storageLimitGB,
  plan,
  onClose,
  onTogglePlan,
  onExportBackup,
  onEmptyTrash,
}) => {
  if (!open) return null;

  const trashedCount = boards.filter((b) => b.status === 'trashed').length;
  const limitMB = storageLimitGB * 1024;
  const percent = Math.min(100, Math.round((usedStorageMB / limitMB) * 100));
  const usedLabel =
    usedStorageMB >= 1024
      ? `${(usedStorageMB / 1024).toFixed(2)} GB`
      : `${usedStorageMB.toFixed(1)} MB`;

  const allItems = boards.filter((b) => b.status !== 'trashed').flatMap((b) => b.items);
  const imageCount = allItems.filter((i) => i.type === 'image').length;
  const videoCount = allItems.filter((i) => i.type === 'video').length;
  const fileCount = allItems.filter((i) => i.type === 'file').length;
  const linkNoteCount = allItems.filter((i) => i.type === 'link' || i.type === 'note').length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Storage and Pro Plan"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-[26px] bg-white/96 backdrop-blur-2xl border border-white shadow-[0_30px_70px_-20px_rgba(30,27,46,0.35)] overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-violet-100 flex items-center justify-between bg-gradient-to-r from-[#F4F0FF] to-white">
          <div className="flex items-center gap-2">
            <Crown className="w-5 h-5 text-amber-500 fill-amber-400" />
            <h2 className="text-base font-extrabold text-slate-800">
              Pinora Storage & Pro Workspace
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Storage Usage Bar */}
          <div className="rounded-2xl bg-[#FAF8FF] border border-violet-100 p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="inline-flex items-center gap-2 text-xs font-bold text-slate-700">
                <HardDrive className="w-4 h-4 text-violet-600" />
                พื้นที่ใช้งาน ({plan} Plan)
              </span>
              <span className="text-xs font-bold text-violet-700 tabular-nums">
                {usedLabel} / {storageLimitGB.toFixed(0)} GB ({percent}%)
              </span>
            </div>
            <div className="h-2.5 rounded-full bg-violet-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#7C5DFA] to-emerald-500 transition-all duration-300"
                style={{ width: `${percent}%` }}
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-4 text-center">
              <div className="rounded-xl bg-white p-2.5 border border-violet-100/60">
                <div className="text-sm font-extrabold text-slate-800 tabular-nums">{imageCount}</div>
                <div className="text-[11px] text-slate-500">Images</div>
              </div>
              <div className="rounded-xl bg-white p-2.5 border border-violet-100/60">
                <div className="text-sm font-extrabold text-slate-800 tabular-nums">{videoCount}</div>
                <div className="text-[11px] text-slate-500">Videos</div>
              </div>
              <div className="rounded-xl bg-white p-2.5 border border-violet-100/60">
                <div className="text-sm font-extrabold text-slate-800 tabular-nums">{fileCount}</div>
                <div className="text-[11px] text-slate-500">Files</div>
              </div>
              <div className="rounded-xl bg-white p-2.5 border border-violet-100/60">
                <div className="text-sm font-extrabold text-slate-800 tabular-nums">
                  {linkNoteCount}
                </div>
                <div className="text-[11px] text-slate-500">Links & Notes</div>
              </div>
            </div>
          </div>

          {/* Pro Plan Benefits */}
          <div className="rounded-2xl border border-violet-200/80 bg-gradient-to-br from-[#F7F4FF] to-white p-4">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-800">Pinora Pro Cloud Sync</h3>
                <p className="text-xs text-slate-500">พื้นที่เพิ่มเป็น 50 GB พร้อมเชื่อม Supabase / Firebase</p>
              </div>
              <span className="text-sm font-extrabold text-violet-700 whitespace-nowrap">
                {plan === 'Pro' ? 'Active' : '฿149 / เดือน'}
              </span>
            </div>

            <ul className="space-y-1.5 text-xs text-slate-600 mb-4">
              <li className="flex items-center gap-2">
                <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                พื้นที่เก็บรูปภาพ วิดีโอ และไฟล์สูงสุด 50 GB
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                ไม่จำกัดจำนวน Visual Boards และ Shared Collaborators
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                สำรองข้อมูลและกู้คืนได้ทุกอุปกรณ์แบบ Real-time
              </li>
            </ul>

            <button
              type="button"
              onClick={onTogglePlan}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#7C5DFA] to-[#684AF2] text-white text-xs font-semibold shadow-md shadow-violet-500/20 hover:brightness-105 transition-all"
            >
              {plan === 'Pro' ? 'สลับกลับเป็น Free Plan (1 GB)' : 'ทดลองเปิดใช้งาน Pro Mode (50 GB)'}
            </button>
          </div>

          {/* Storage Actions */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={onExportBackup}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              ดาวน์โหลดไฟล์สำรอง JSON
            </button>

            {trashedCount > 0 && (
              <button
                type="button"
                onClick={onEmptyTrash}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-semibold transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                ล้างถังขยะ ({trashedCount} บอร์ด)
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
