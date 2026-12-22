import React, { useEffect, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  ExternalLink,
  FileText,
  Hash,
  Play,
  Save,
  StickyNote,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { SavedItem } from '../types/pinora';
import { VisualTile } from './VisualTile';

interface MediaLightboxModalProps {
  item: SavedItem | null;
  siblings?: SavedItem[];
  boardTitle?: string;
  readOnly?: boolean;
  onClose: () => void;
  onNavigate?: (item: SavedItem) => void;
  onUpdateItem?: (
    boardId: string,
    itemId: string,
    updates: { title?: string; subtitle?: string; content?: string; tags?: string[] }
  ) => void;
}

export function getEmbedVideoUrl(rawUrl?: string): string | null {
  if (!rawUrl) return null;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '');

    if (host === 'youtu.be') {
      const id = parsed.pathname.split('/').filter(Boolean)[0];
      if (id && /^[a-zA-Z0-9_-]{6,16}$/.test(id)) {
        return `https://www.youtube.com/embed/${id}?autoplay=1&rel=0`;
      }
    }

    if (host === 'youtube.com' || host === 'm.youtube.com') {
      const v = parsed.searchParams.get('v');
      if (v && /^[a-zA-Z0-9_-]{6,16}$/.test(v)) {
        return `https://www.youtube.com/embed/${v}?autoplay=1&rel=0`;
      }
      const parts = parsed.pathname.split('/').filter(Boolean);
      if (
        (parts[0] === 'shorts' || parts[0] === 'embed') &&
        parts[1] &&
        /^[a-zA-Z0-9_-]{6,16}$/.test(parts[1])
      ) {
        return `https://www.youtube.com/embed/${parts[1]}?autoplay=1&rel=0`;
      }
    }

    if (host === 'vimeo.com') {
      const id = parsed.pathname.split('/').filter(Boolean)[0];
      if (id && /^\d{4,14}$/.test(id)) {
        return `https://player.vimeo.com/video/${id}?autoplay=1`;
      }
    }

    return null;
  } catch {
    return null;
  }
}

export const MediaLightboxModal: React.FC<MediaLightboxModalProps> = ({
  item,
  siblings = [],
  boardTitle,
  readOnly = false,
  onClose,
  onNavigate,
  onUpdateItem,
}) => {
  const [zoomed, setZoomed] = useState(false);
  const [copied, setCopied] = useState(false);
  const [editingNote, setEditingNote] = useState(false);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftContent, setDraftContent] = useState('');
  const [draftTagsRaw, setDraftTagsRaw] = useState('');

  useEffect(() => {
    if (!item) return;
    setZoomed(false);
    setEditingNote(false);
    setDraftTitle(item.title);
    setDraftContent(item.content || item.subtitle || '');
    setDraftTagsRaw((item.tags || []).map((t) => `#${t}`).join(' '));
  }, [item]);

  const currentIndex = item ? siblings.findIndex((s) => s.id === item.id) : -1;
  const hasPrev = currentIndex > 0;
  const hasNext = currentIndex >= 0 && currentIndex < siblings.length - 1;

  useEffect(() => {
    if (!item) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (!editingNote && e.key === 'ArrowLeft' && hasPrev && onNavigate) {
        onNavigate(siblings[currentIndex - 1]);
      } else if (!editingNote && e.key === 'ArrowRight' && hasNext && onNavigate) {
        onNavigate(siblings[currentIndex + 1]);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [item, editingNote, hasPrev, hasNext, siblings, currentIndex, onClose, onNavigate]);

  if (!item) return null;

  const embedUrl = getEmbedVideoUrl(item.url);

  const handleCopyText = (val: string) => {
    navigator.clipboard?.writeText(val);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  const handleSaveEdits = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onUpdateItem || readOnly) return;
    const parsedTags = draftTagsRaw
      .split(/[\s,]+/)
      .map((t) => t.replace(/^#+/, '').trim().toLowerCase())
      .filter(Boolean)
      .slice(0, 10);

    onUpdateItem(item.boardId, item.id, {
      title: draftTitle.trim() || item.title,
      content: item.type === 'note' ? draftContent : undefined,
      subtitle: item.type !== 'note' ? draftContent : undefined,
      tags: parsedTags,
    });
    setEditingNote(false);
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-3 sm:p-6 bg-slate-950/80 backdrop-blur-md"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={item.title}
    >
      {/* Prev / Next Gallery Arrows */}
      {hasPrev && onNavigate && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onNavigate(siblings[currentIndex - 1]);
          }}
          aria-label="Previous item"
          className="hidden md:flex fixed left-5 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white items-center justify-center backdrop-blur-md transition-colors z-10"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>
      )}

      {hasNext && onNavigate && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onNavigate(siblings[currentIndex + 1]);
          }}
          aria-label="Next item"
          className="hidden md:flex fixed right-5 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white items-center justify-center backdrop-blur-md transition-colors z-10"
        >
          <ChevronRight className="w-6 h-6" />
        </button>
      )}

      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl max-h-[92vh] rounded-[26px] bg-white/97 backdrop-blur-2xl border border-white/80 shadow-[0_32px_90px_-20px_rgba(0,0,0,0.6)] flex flex-col overflow-hidden"
      >
        {/* Top Bar */}
        <div className="px-5 py-3.5 border-b border-violet-100 flex items-center justify-between gap-3 bg-gradient-to-r from-[#FAF8FF] to-white">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[11px] font-semibold text-violet-600">
              <span className="capitalize">{item.type}</span>
              {boardTitle && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="truncate text-slate-500">{boardTitle}</span>
                </>
              )}
              {siblings.length > 1 && currentIndex >= 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums text-slate-400">
                    {currentIndex + 1} / {siblings.length}
                  </span>
                </>
              )}
            </div>
            <h2 className="text-base font-extrabold text-slate-800 truncate">{item.title}</h2>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {item.type === 'image' && item.imageUrl && (
              <button
                type="button"
                onClick={() => setZoomed((z) => !z)}
                className="p-2 rounded-xl text-slate-500 hover:bg-violet-50 hover:text-violet-700 transition-colors"
                title={zoomed ? 'ย่อภาพ' : 'ซูมภาพ'}
              >
                {zoomed ? <ZoomOut className="w-4 h-4" /> : <ZoomIn className="w-4 h-4" />}
              </button>
            )}

            {(item.url || item.content) && (
              <button
                type="button"
                onClick={() => handleCopyText(item.url || item.content || '')}
                className="p-2 rounded-xl text-slate-500 hover:bg-violet-50 hover:text-violet-700 transition-colors"
                title="คัดลอก"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
              </button>
            )}

            {item.url && /^https?:\/\//i.test(item.url) && (
              <a
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-violet-50 text-violet-700 hover:bg-violet-100 text-xs font-semibold transition-colors whitespace-nowrap"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                เปิดต้นทาง
              </a>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Close lightbox"
              className="p-2 rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Media Viewport */}
        <div className="flex-1 overflow-auto bg-[#0F1021]/95 flex items-center justify-center min-h-[280px] sm:min-h-[380px]">
          {embedUrl ? (
            <div className="w-full aspect-video max-h-[64vh]">
              <iframe
                src={embedUrl}
                title={item.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="w-full h-full border-0"
              />
            </div>
          ) : item.type === 'image' || (item.type === 'video' && !embedUrl) ? (
            <div className="relative w-full flex items-center justify-center p-4 overflow-auto">
              {item.imageUrl ? (
                <img
                  src={item.imageUrl}
                  alt={item.title}
                  referrerPolicy="no-referrer"
                  onClick={() => item.type === 'image' && setZoomed((z) => !z)}
                  className={`rounded-xl shadow-2xl transition-transform duration-200 ${
                    item.type === 'image' ? 'cursor-zoom-in' : ''
                  } ${zoomed ? 'scale-150 cursor-zoom-out' : 'max-h-[62vh] w-auto object-contain'}`}
                />
              ) : (
                <div className="w-full max-w-2xl aspect-video rounded-2xl overflow-hidden relative">
                  <VisualTile
                    scenicPreset={item.scenicPreset}
                    alt={item.title}
                    className="w-full h-full"
                  />
                  {item.type === 'video' && (
                    <div className="absolute inset-0 bg-slate-950/35 flex flex-col items-center justify-center text-white p-4 text-center">
                      <span className="w-14 h-14 rounded-full bg-white/20 backdrop-blur-md border border-white/70 flex items-center justify-center mb-3">
                        <Play className="w-6 h-6 fill-white ml-0.5" />
                      </span>
                      <p className="text-sm font-bold">{item.title}</p>
                      <p className="text-xs text-white/80 mt-1">
                        {item.duration ? `ความยาว ${item.duration}` : 'Video Bookmark'}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : item.type === 'note' ? (
            <div className="w-full h-full bg-[#FFFDF7] p-6 sm:p-10 text-left overflow-y-auto">
              <div className="max-w-2xl mx-auto">
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 mb-3">
                  <StickyNote className="w-4 h-4" />
                  Pinora Note Reader
                </div>
                {editingNote ? (
                  <form onSubmit={handleSaveEdits} className="space-y-3">
                    <input
                      type="text"
                      value={draftTitle}
                      onChange={(e) => setDraftTitle(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-amber-200 bg-white text-base font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-violet-400"
                    />
                    <textarea
                      rows={8}
                      value={draftContent}
                      onChange={(e) => setDraftContent(e.target.value)}
                      className="w-full px-3.5 py-3 rounded-xl border border-amber-200 bg-white text-sm text-slate-700 leading-relaxed focus:outline-none focus:ring-2 focus:ring-violet-400"
                    />
                    <input
                      type="text"
                      value={draftTagsRaw}
                      onChange={(e) => setDraftTagsRaw(e.target.value)}
                      placeholder="#note #idea #reading"
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-violet-400"
                    />
                    <div className="flex items-center gap-2">
                      <button
                        type="submit"
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#7C3AED] text-white text-xs font-semibold hover:bg-violet-700"
                      >
                        <Save className="w-3.5 h-3.5" />
                        บันทึกโน้ต
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingNote(false)}
                        className="px-4 py-2 rounded-xl bg-slate-100 text-slate-600 text-xs font-semibold"
                      >
                        ยกเลิก
                      </button>
                    </div>
                  </form>
                ) : (
                  <>
                    <h3 className="text-xl font-extrabold text-slate-800 mb-4">{item.title}</h3>
                    <div className="text-[15px] text-slate-700 whitespace-pre-line leading-7">
                      {item.content || 'ไม่มีเนื้อหา'}
                    </div>
                  </>
                )}
              </div>
            </div>
          ) : (
            <div className="w-full bg-[#FAF8FF] p-8 sm:p-10 text-center">
              {item.imageUrl ? (
                <img
                  src={item.imageUrl}
                  alt={item.title}
                  referrerPolicy="no-referrer"
                  className="max-h-64 mx-auto rounded-2xl shadow-md mb-5 object-cover"
                />
              ) : (
                <div className="w-16 h-16 rounded-2xl bg-violet-100 text-violet-600 flex items-center justify-center mx-auto mb-4">
                  <FileText className="w-8 h-8" />
                </div>
              )}
              <h3 className="text-lg font-extrabold text-slate-800">{item.fileName || item.title}</h3>
              {item.subtitle && (
                <p className="text-sm text-slate-500 mt-2 max-w-xl mx-auto leading-relaxed">
                  {item.subtitle}
                </p>
              )}
              {item.fileSizeMB && (
                <p className="text-xs font-semibold text-violet-600 mt-2 tabular-nums">
                  ขนาดไฟล์ {item.fileSizeMB} MB
                </p>
              )}
            </div>
          )}
        </div>

        {/* Footer Caption & Tags */}
        <div className="px-5 py-3.5 border-t border-violet-100 bg-white flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            {item.type !== 'note' && item.subtitle && (
              <p className="text-xs text-slate-600 line-clamp-2">{item.subtitle}</p>
            )}
            <div className="flex flex-wrap items-center gap-2 mt-1">
              {(item.tags || []).map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-0.5 text-xs font-semibold text-violet-600"
                >
                  <Hash className="w-3 h-3" />
                  {tag}
                </span>
              ))}
              {(!item.tags || item.tags.length === 0) && (
                <span className="text-xs text-slate-400">ยังไม่ได้ติดแท็ก</span>
              )}
            </div>
          </div>

          {!readOnly && onUpdateItem && !editingNote && (
            <button
              type="button"
              onClick={() => setEditingNote(true)}
              className="px-3.5 py-1.5 rounded-xl bg-violet-50 hover:bg-violet-100 text-violet-700 text-xs font-semibold transition-colors whitespace-nowrap"
            >
              {item.type === 'note' ? 'แก้ไขโน้ต & แท็ก' : 'แก้ไขแท็ก / คำอธิบาย'}
            </button>
          )}
        </div>

        {/* Inline Edit Form for non-note items when editing tags/description */}
        {editingNote && item.type !== 'note' && !readOnly && (
          <form
            onSubmit={handleSaveEdits}
            className="px-5 py-3 border-t border-violet-100 bg-[#FAF8FF] flex flex-col sm:flex-row items-stretch sm:items-center gap-2"
          >
            <input
              type="text"
              value={draftContent}
              onChange={(e) => setDraftContent(e.target.value)}
              placeholder="คำอธิบายสั้นๆ..."
              className="flex-1 px-3 py-1.5 rounded-xl border border-violet-200 bg-white text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-violet-400"
            />
            <input
              type="text"
              value={draftTagsRaw}
              onChange={(e) => setDraftTagsRaw(e.target.value)}
              placeholder="#design #react #travel"
              className="flex-1 px-3 py-1.5 rounded-xl border border-violet-200 bg-white text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-violet-400"
            />
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="submit"
                className="px-3.5 py-1.5 rounded-xl bg-[#7C3AED] text-white text-xs font-semibold hover:bg-violet-700"
              >
                บันทึก
              </button>
              <button
                type="button"
                onClick={() => setEditingNote(false)}
                className="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-600 text-xs font-semibold"
              >
                ยกเลิก
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
