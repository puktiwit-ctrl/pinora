import React, { useEffect, useState } from 'react';
import {
  CheckSquare,
  FileText,
  Hash,
  Image as ImageIcon,
  Link2,
  Loader2,
  Sparkles,
  StickyNote,
  UploadCloud,
  Video,
  X,
} from 'lucide-react';
import { normalizeTags } from '../services/cloudSync';
import { Board, ItemType, SavedItem } from '../types/pinora';
import { DroppedPayload } from './AddNewCardTile';

interface LinkPreviewResponse {
  url: string;
  domain: string;
  title: string;
  subtitle: string;
  imageUrl: string;
  detectedType: 'link' | 'video';
  suggestedBoardKeyword: string;
  suggestedTags: string[];
}

interface UniversalSaveModalProps {
  open: boolean;
  boards: Board[];
  defaultBoardId?: string;
  initialPayload?: DroppedPayload | null;
  isCloudSignedIn?: boolean;
  onClose: () => void;
  onSaveItem: (boardId: string, item: Omit<SavedItem, 'id' | 'boardId' | 'createdAt'>) => void;
  onSaveTask: (boardId: string, taskText: string) => void;
}

export const UniversalSaveModal: React.FC<UniversalSaveModalProps> = ({
  open,
  boards,
  defaultBoardId,
  initialPayload,
  isCloudSignedIn = false,
  onClose,
  onSaveItem,
  onSaveTask,
}) => {
  const [itemType, setItemType] = useState<ItemType>('link');
  const [boardId, setBoardId] = useState<string>('');
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [url, setUrl] = useState('');
  const [content, setContent] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [duration, setDuration] = useState('05:00');
  const [fileName, setFileName] = useState('');
  const [fileSizeMB, setFileSizeMB] = useState<number>(2.4);
  const [tagsRaw, setTagsRaw] = useState('');

  // Auto Link Preview & Smart Organize state
  const [fetchingPreview, setFetchingPreview] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [suggestedBoard, setSuggestedBoard] = useState<Board | null>(null);

  const activeBoards = boards.filter((b) => b.status === 'active');

  const fetchLinkMetadata = async (rawUrl: string) => {
    const trimmed = rawUrl.trim();
    if (!trimmed || trimmed.length < 4 || !trimmed.includes('.')) return;

    setFetchingPreview(true);
    setPreviewError(null);
    setSuggestedBoard(null);

    try {
      const resp = await fetch('/api/link-preview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: trimmed }),
      });
      const data = (await resp.json()) as LinkPreviewResponse & { error?: string };
      if (!resp.ok) {
        setPreviewError(data.error || 'ไม่สามารถดึงข้อมูลลิงก์ได้');
        return;
      }

      if (data.title) setTitle(data.title);
      if (data.subtitle) setSubtitle(data.subtitle);
      if (data.imageUrl) setImageUrl(data.imageUrl);
      if (data.detectedType === 'video') {
        setItemType('video');
      }
      if (data.suggestedTags?.length) {
        setTagsRaw(data.suggestedTags.map((t) => `#${t}`).join(' '));
      }

      if (data.suggestedBoardKeyword) {
        const kw = data.suggestedBoardKeyword.toLowerCase();
        const match = activeBoards.find(
          (b) =>
            b.title.toLowerCase().includes(kw) ||
            (b.description && b.description.toLowerCase().includes(kw))
        );
        if (match) {
          setSuggestedBoard(match);
          if (!defaultBoardId) {
            setBoardId(match.id);
          }
        }
      }
    } catch {
      setPreviewError('ไม่สามารถเชื่อมต่อเพื่อดึงภาพปกได้ แต่ยังบันทึกลิงก์ได้ปกติ');
    } finally {
      setFetchingPreview(false);
    }
  };

  useEffect(() => {
    if (!open) return;
    const active = boards.filter((b) => b.status === 'active');
    setBoardId(defaultBoardId || active[0]?.id || '');
    setPreviewError(null);
    setSuggestedBoard(null);
    setFetchingPreview(false);

    if (initialPayload) {
      setItemType(initialPayload.type);
      setTitle(initialPayload.title || '');
      setUrl(initialPayload.url || '');
      setContent(initialPayload.content || '');
      setImageUrl(initialPayload.imageUrl || '');
      setFileName(initialPayload.fileName || '');
      setFileSizeMB(initialPayload.fileSizeMB || 2.4);
      setSubtitle('');
      setTagsRaw('');

      if (initialPayload.type === 'link' && initialPayload.url) {
        void fetchLinkMetadata(initialPayload.url);
      }
    } else {
      setItemType('link');
      setTitle('');
      setSubtitle('');
      setUrl('');
      setContent('');
      setImageUrl('');
      setDuration('05:00');
      setFileName('');
      setFileSizeMB(2.4);
      setTagsRaw('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, defaultBoardId, initialPayload]);

  if (!open) return null;

  const handleFilePick = (file: File) => {
    const sizeMB = Number(Math.max(0.1, file.size / (1024 * 1024)).toFixed(1));
    setFileName(file.name);
    setFileSizeMB(sizeMB);
    if (!title.trim()) {
      setTitle(file.name.replace(/\.[^/.]+$/, ''));
    }

    if (file.type.startsWith('image/')) {
      setItemType('image');
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setImageUrl(reader.result);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const extractDomain = (rawUrl: string) => {
    try {
      const parsed = new URL(rawUrl.startsWith('http') ? rawUrl : `https://${rawUrl}`);
      return parsed.hostname.replace(/^www\./, '');
    } catch {
      return rawUrl;
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const targetBoard = boardId || activeBoards[0]?.id;
    if (!targetBoard) return;

    if (itemType === 'task') {
      if (!title.trim()) return;
      onSaveTask(targetBoard, title.trim());
      onClose();
      return;
    }

    const normalizedUrl =
      url.trim() && !/^https?:\/\//i.test(url.trim()) ? `https://${url.trim()}` : url.trim();

    const finalTitle =
      title.trim() ||
      fileName.trim() ||
      (normalizedUrl ? extractDomain(normalizedUrl) : 'Saved Item');

    const parsedTags = normalizeTags(tagsRaw.split(/[\s,]+/).filter(Boolean));

    onSaveItem(targetBoard, {
      type: itemType,
      title: finalTitle,
      subtitle: subtitle.trim() || undefined,
      url: normalizedUrl || undefined,
      domain: normalizedUrl ? extractDomain(normalizedUrl) : undefined,
      content: itemType === 'note' ? content.trim() : undefined,
      imageUrl:
        itemType === 'image' || itemType === 'video' || itemType === 'link'
          ? imageUrl.trim() || undefined
          : undefined,
      duration: itemType === 'video' ? duration.trim() || '05:00' : undefined,
      fileName: itemType === 'file' ? fileName.trim() || finalTitle : undefined,
      fileSizeMB:
        itemType === 'file' || itemType === 'image' || itemType === 'video'
          ? fileSizeMB
          : undefined,
      tags: parsedTags,
    });
    onClose();
  };

  const types: Array<{ id: ItemType; label: string; icon: React.ReactNode }> = [
    { id: 'link', label: 'Link', icon: <Link2 className="w-3.5 h-3.5" /> },
    { id: 'image', label: 'Image', icon: <ImageIcon className="w-3.5 h-3.5" /> },
    { id: 'video', label: 'Video', icon: <Video className="w-3.5 h-3.5" /> },
    { id: 'file', label: 'File', icon: <FileText className="w-3.5 h-3.5" /> },
    { id: 'note', label: 'Note', icon: <StickyNote className="w-3.5 h-3.5" /> },
    { id: 'task', label: 'Task', icon: <CheckSquare className="w-3.5 h-3.5" /> },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Universal Quick Save"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-[26px] bg-white/96 backdrop-blur-2xl border border-white shadow-[0_30px_70px_-20px_rgba(30,27,46,0.35)]"
      >
        <div className="px-6 py-4 border-b border-violet-100 flex items-center justify-between bg-gradient-to-r from-[#FAF8FF] to-white sticky top-0 z-10">
          <div>
            <h2 className="text-base font-extrabold text-slate-800">Universal Save</h2>
            <p className="text-xs text-slate-500">
              วางลิงก์ดึงปกอัตโนมัติ หรือเก็บรูป วิดีโอ ไฟล์ โน้ต และ #Tags
            </p>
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

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Type Switcher */}
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5 p-1 rounded-2xl bg-violet-50/90">
            {types.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setItemType(t.id)}
                className={`flex items-center justify-center gap-1 py-2 px-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
                  itemType === t.id
                    ? 'bg-white text-violet-700 shadow-xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {t.icon}
                <span>{t.label}</span>
              </button>
            ))}
          </div>

          {/* URL Field with Auto Link Preview */}
          {(itemType === 'link' || itemType === 'video') && (
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-700">
                {itemType === 'video' ? 'ลิงก์วิดีโอ (YouTube, Vimeo, หรือ URL)' : 'วางลิงก์ (URL)'}
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  onPaste={(e) => {
                    const pasted = e.clipboardData.getData('text/plain').trim();
                    if (pasted && /^https?:\/\//i.test(pasted)) {
                      setTimeout(() => void fetchLinkMetadata(pasted), 60);
                    }
                  }}
                  placeholder="https://youtube.com/watch?v=... หรือลิงก์บทความ"
                  required={itemType === 'link'}
                  className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-violet-400"
                />
                <button
                  type="button"
                  onClick={() => void fetchLinkMetadata(url)}
                  disabled={fetchingPreview || !url.trim()}
                  className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-violet-100 hover:bg-violet-200/80 text-violet-700 text-xs font-semibold transition-colors whitespace-nowrap disabled:opacity-50"
                >
                  {fetchingPreview ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5" />
                  )}
                  <span>ดึงปกอัตโนมัติ</span>
                </button>
              </div>

              {previewError && (
                <p className="text-[11px] text-amber-600">{previewError}</p>
              )}

              {imageUrl && (itemType === 'link' || itemType === 'video') && (
                <div className="rounded-2xl overflow-hidden border border-violet-100 bg-violet-50/40 flex items-center gap-3 p-2">
                  <img
                    src={imageUrl}
                    alt="Link preview"
                    referrerPolicy="no-referrer"
                    className="w-20 h-14 rounded-xl object-cover shrink-0 bg-white"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold text-slate-800 truncate">
                      {title || extractDomain(url)}
                    </div>
                    <div className="text-[11px] text-slate-500 line-clamp-2">
                      {subtitle || extractDomain(url)}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Destination Board + Smart Organize Suggestion */}
          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <label className="text-xs font-semibold text-slate-700">เก็บไว้ในบอร์ด</label>
              {suggestedBoard && (
                <button
                  type="button"
                  onClick={() => setBoardId(suggestedBoard.id)}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-violet-700 hover:underline"
                >
                  <Sparkles className="w-3 h-3" />
                  แนะนำ: {suggestedBoard.title}
                </button>
              )}
            </div>
            <select
              value={boardId}
              onChange={(e) => setBoardId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-violet-200 text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-violet-400"
            >
              {activeBoards.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.title}
                </option>
              ))}
            </select>
          </div>

          {/* File / Image Uploader */}
          {(itemType === 'image' || itemType === 'file') && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                {itemType === 'image' ? 'อัปโหลดรูปภาพ หรือวาง Image URL' : 'เลือกไฟล์ที่ต้องการบันทึก'}
              </label>
              <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-violet-200 bg-violet-50/40 hover:bg-violet-50/80 p-4 cursor-pointer transition-colors text-center">
                <UploadCloud className="w-6 h-6 text-violet-500 mb-1" />
                <span className="text-xs font-semibold text-violet-700">
                  {fileName ? `เลือกไฟล์: ${fileName} (${fileSizeMB} MB)` : 'คลิกเพื่อเลือกไฟล์จากเครื่อง'}
                </span>
                <span className="text-[11px] text-slate-400 mt-0.5">
                  {itemType === 'image'
                    ? isCloudSignedIn
                      ? 'แนะนำวาง Image URL เพื่อให้ซิงก์ภาพข้ามอุปกรณ์ได้ทันที'
                      : 'PNG, JPG, WebP'
                    : 'PDF, ZIP, DOCX, FIG, MP4'}
                </span>
                <input
                  type="file"
                  accept={itemType === 'image' ? 'image/*' : '*/*'}
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleFilePick(f);
                  }}
                />
              </label>

              {itemType === 'image' && (
                <>
                  <input
                    type="text"
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    placeholder="หรือวาง URL รูปภาพ (https://...) โดยตรง..."
                    className="mt-2 w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-violet-400"
                  />
                  {imageUrl && (
                    <img
                      src={imageUrl}
                      alt="Preview"
                      referrerPolicy="no-referrer"
                      className="mt-2 h-28 w-full object-cover rounded-xl border border-violet-100"
                    />
                  )}
                </>
              )}
            </div>
          )}

          {/* Title / Task Name */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              {itemType === 'task' ? 'ชื่องาน Checklist' : 'ชื่อรายการ'}
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                itemType === 'task'
                  ? 'เช่น สรุปโน้ตบทเรียน React 19'
                  : 'ตั้งชื่อให้ค้นหาง่ายในอนาคต...'
              }
              required
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-violet-400"
            />
          </div>

          {/* Video Duration */}
          {itemType === 'video' && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                ความยาววิดีโอ (เช่น 12:34)
              </label>
              <input
                type="text"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                placeholder="12:34"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-violet-400"
              />
            </div>
          )}

          {/* Note Content */}
          {itemType === 'note' && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                เนื้อหาโน้ต
              </label>
              <textarea
                rows={4}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="พิมพ์โน้ต ไอเดีย หรือข้อความสำคัญที่อยากเก็บไว้..."
                required
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-violet-400 resize-none"
              />
            </div>
          )}

          {/* Optional Note/Subtitle + #Tags */}
          {itemType !== 'task' && (
            <>
              {itemType !== 'note' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    คำอธิบายเพิ่มเติม (ไม่บังคับ)
                  </label>
                  <input
                    type="text"
                    value={subtitle}
                    onChange={(e) => setSubtitle(e.target.value)}
                    placeholder="บันทึกช่วยจำสั้นๆ..."
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-violet-400"
                  />
                </div>
              )}

              <div>
                <label className="flex items-center gap-1 text-xs font-semibold text-slate-700 mb-1.5">
                  <Hash className="w-3.5 h-3.5 text-violet-500" />
                  แท็ก (#Tags) — คั่นด้วยเว้นวรรคหรือลูกน้ำ
                </label>
                <input
                  type="text"
                  value={tagsRaw}
                  onChange={(e) => setTagsRaw(e.target.value)}
                  placeholder="#react #design #japan"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-violet-400"
                />
              </div>
            </>
          )}

          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#7C5DFA] to-[#684AF2] text-white text-xs font-semibold shadow-md shadow-violet-500/25 hover:brightness-105 transition-all"
            >
              บันทึกลง Pinora
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
