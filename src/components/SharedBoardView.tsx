import React, { useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  ExternalLink,
  FileText,
  Globe,
  Hash,
  Link2,
  Play,
  StickyNote,
} from 'lucide-react';
import { Board, SavedItem } from '../types/pinora';
import { BoardIcon } from './BoardIcon';
import { MediaLightboxModal } from './MediaLightboxModal';
import { PinoraLogo } from './PinoraLogo';
import { VisualTile } from './VisualTile';

interface SharedBoardViewProps {
  board: Board | null;
  loading: boolean;
  error: string | null;
  onExitShareView: () => void;
}

export const SharedBoardView: React.FC<SharedBoardViewProps> = ({
  board,
  loading,
  error,
  onExitShareView,
}) => {
  const [previewItem, setPreviewItem] = useState<SavedItem | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  const handleCopyShareLink = () => {
    navigator.clipboard?.writeText(window.location.href);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 1800);
  };

  return (
    <div className="min-h-screen pinora-canvas text-[#1E1B2E]">
      <header className="sticky top-0 z-30 bg-white/80 backdrop-blur-xl border-b border-violet-100/80 px-4 sm:px-8 py-3.5">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onExitShareView}
            className="text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 rounded-xl"
          >
            <PinoraLogo />
          </button>

          <div className="flex items-center gap-2.5">
            {board && (
              <button
                type="button"
                onClick={handleCopyShareLink}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-violet-50 hover:bg-violet-100 text-violet-700 text-xs font-semibold transition-colors whitespace-nowrap"
              >
                {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedLink ? 'คัดลอกลิงก์แล้ว' : 'คัดลอกลิงก์แชร์'}
              </button>
            )}
            <button
              type="button"
              onClick={onExitShareView}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#7C5DFA] to-[#684AF2] text-white text-xs font-semibold shadow-sm hover:brightness-105 transition-all whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              เปิด Pinora ของฉัน
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-8 py-8">
        {loading ? (
          <div className="glass-card rounded-[24px] p-12 text-center">
            <div className="w-8 h-8 border-2 border-violet-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            <p className="text-sm font-semibold text-slate-700">กำลังโหลดบอร์ดที่แชร์...</p>
          </div>
        ) : error || !board ? (
          <div className="glass-card rounded-[24px] p-12 text-center max-w-lg mx-auto">
            <h1 className="text-lg font-extrabold text-slate-800">ไม่พบบอร์ดที่แชร์ หรือบอร์ดถูกตั้งเป็นส่วนตัว</h1>
            <p className="text-xs text-slate-500 mt-2">
              {error || 'เจ้าของบอร์ดอาจปิดการแชร์สาธารณะหรือลบลิงก์นี้ไปแล้ว'}
            </p>
            <button
              type="button"
              onClick={onExitShareView}
              className="mt-5 inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#7C3AED] text-white text-xs font-semibold hover:bg-violet-700"
            >
              กลับสู่หน้าหลัก Pinora
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="glass-card rounded-[24px] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-violet-100/90 flex items-center justify-center shrink-0">
                  <BoardIcon icon={board.icon} className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2 text-xs font-semibold text-violet-600">
                    <Globe className="w-3.5 h-3.5" />
                    <span>Shared Board (Read-Only)</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-slate-500 tabular-nums">
                      {board.items.length} items · {board.tasks.length} tasks
                    </span>
                  </div>
                  <h1 className="text-2xl font-extrabold text-slate-800 mt-1">{board.title}</h1>
                  {board.description && (
                    <p className="text-sm text-slate-500 mt-1">{board.description}</p>
                  )}
                </div>
              </div>
            </div>

            {board.tasks.length > 0 && (
              <div className="glass-card rounded-[22px] p-5">
                <h2 className="text-sm font-bold text-slate-800 mb-3">Checklist</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {board.tasks.map((t) => (
                    <div
                      key={t.id}
                      className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-white/80 border border-violet-100/80"
                    >
                      <span
                        className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 ${
                          t.completed ? 'bg-[#7C5DFA] text-white' : 'border border-slate-300'
                        }`}
                      >
                        {t.completed && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                      </span>
                      <span
                        className={`text-xs ${
                          t.completed ? 'line-through text-slate-400' : 'text-slate-700 font-medium'
                        }`}
                      >
                        {t.text}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {board.items.map((item) => (
                <div
                  key={item.id}
                  onClick={() => setPreviewItem(item)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setPreviewItem(item);
                    }
                  }}
                  className="glass-card glass-card-hover rounded-[20px] p-4 flex flex-col justify-between text-left"
                >
                  <div>
                    {(item.imageUrl || item.scenicPreset) && (
                      <div className="relative h-40 rounded-xl overflow-hidden mb-3">
                        <VisualTile
                          imageUrl={item.imageUrl}
                          scenicPreset={item.scenicPreset}
                          alt={item.title}
                          className="w-full h-full"
                        />
                        {item.type === 'video' && (
                          <div className="absolute inset-0 bg-slate-950/25 flex items-center justify-center">
                            <span className="w-10 h-10 rounded-full bg-slate-900/60 border border-white/80 text-white flex items-center justify-center">
                              <Play className="w-4 h-4 fill-white ml-0.5" />
                            </span>
                          </div>
                        )}
                      </div>
                    )}
                    {item.type === 'file' && !item.imageUrl && (
                      <div className="h-24 rounded-xl bg-[#F4F1FF] flex flex-col items-center justify-center p-3 mb-3">
                        <FileText className="w-6 h-6 text-violet-600 mb-1" />
                        <span className="text-xs font-bold text-slate-800 truncate w-full text-center">
                          {item.fileName || item.title}
                        </span>
                      </div>
                    )}
                    {item.type === 'link' && !item.imageUrl && (
                      <div className="rounded-xl bg-violet-50/70 p-2.5 mb-3 flex items-center gap-2">
                        <Link2 className="w-4 h-4 text-violet-600 shrink-0" />
                        <span className="text-xs font-semibold text-violet-700 truncate">
                          {item.domain || item.url}
                        </span>
                      </div>
                    )}
                    {item.type === 'note' && (
                      <div className="rounded-xl bg-amber-50/80 border border-amber-100 p-3 mb-3">
                        <div className="flex items-center gap-1 text-[11px] font-semibold text-amber-700 mb-1">
                          <StickyNote className="w-3 h-3" />
                          Note
                        </div>
                        <p className="text-xs text-slate-700 line-clamp-3 whitespace-pre-line">
                          {item.content}
                        </p>
                      </div>
                    )}
                    <h3 className="text-sm font-bold text-slate-800 line-clamp-1">{item.title}</h3>
                    {item.subtitle && (
                      <p className="text-xs text-slate-500 mt-1 line-clamp-2">{item.subtitle}</p>
                    )}
                  </div>

                  <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                    <div className="flex flex-wrap gap-1.5 min-w-0">
                      {(item.tags || []).slice(0, 3).map((tag) => (
                        <span
                          key={tag}
                          className="inline-flex items-center text-[11px] font-semibold text-violet-600"
                        >
                          <Hash className="w-2.5 h-2.5" />
                          {tag}
                        </span>
                      ))}
                    </div>
                    {item.url && /^https?:\/\//i.test(item.url) && (
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-violet-700 hover:bg-violet-50"
                        title="เปิดลิงก์"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      <MediaLightboxModal
        item={previewItem}
        siblings={board?.items || []}
        boardTitle={board?.title}
        readOnly
        onClose={() => setPreviewItem(null)}
        onNavigate={(next) => setPreviewItem(next)}
      />
    </div>
  );
};
