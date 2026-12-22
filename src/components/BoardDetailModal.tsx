import React, { useState } from 'react';
import {
  Archive,
  ArrowRightLeft,
  Check,
  Copy,
  Expand,
  ExternalLink,
  FileText,
  Globe,
  Hash,
  Link2,
  Pencil,
  Pin,
  Play,
  Plus,
  RotateCcw,
  Share2,
  Star,
  StickyNote,
  Trash2,
  X,
} from 'lucide-react';
import { Board, SavedItem } from '../types/pinora';
import { BoardIcon } from './BoardIcon';
import { VisualTile } from './VisualTile';

interface BoardDetailModalProps {
  board: Board | null;
  allActiveBoards: Board[];
  isCloudSignedIn: boolean;
  onClose: () => void;
  onRenameBoard: (boardId: string, title: string, description: string) => void;
  onToggleTask: (boardId: string, taskId: string) => void;
  onAddTask: (boardId: string, text: string) => void;
  onDeleteTask: (boardId: string, taskId: string) => void;
  onDeleteItem: (boardId: string, itemId: string) => void;
  onMoveItem: (fromBoardId: string, toBoardId: string, item: SavedItem) => void;
  onPreviewItem: (item: SavedItem, siblings: SavedItem[], boardTitle: string) => void;
  onSelectTag: (tag: string) => void;
  onToggleShareBoard: (boardId: string) => void;
  onOpenQuickAdd: (boardId: string) => void;
  onTogglePin: (boardId: string) => void;
  onToggleStar: (boardId: string) => void;
  onArchiveBoard: (boardId: string) => void;
  onTrashBoard: (boardId: string) => void;
  onRestoreBoard: (boardId: string) => void;
}

type InnerFilter = 'all' | SavedItem['type'];

export const BoardDetailModal: React.FC<BoardDetailModalProps> = ({
  board,
  allActiveBoards,
  isCloudSignedIn,
  onClose,
  onRenameBoard,
  onToggleTask,
  onAddTask,
  onDeleteTask,
  onDeleteItem,
  onMoveItem,
  onPreviewItem,
  onSelectTag,
  onToggleShareBoard,
  onOpenQuickAdd,
  onTogglePin,
  onToggleStar,
  onArchiveBoard,
  onTrashBoard,
  onRestoreBoard,
}) => {
  const [innerFilter, setInnerFilter] = useState<InnerFilter>('all');
  const [newTaskText, setNewTaskText] = useState('');
  const [editingMeta, setEditingMeta] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [movingItemId, setMovingItemId] = useState<string | null>(null);

  if (!board) return null;

  const completedTasks = board.tasks.filter((t) => t.completed).length;
  const progressPercent =
    board.tasks.length > 0 ? Math.round((completedTasks / board.tasks.length) * 100) : 0;

  const visibleItems =
    innerFilter === 'all'
      ? board.items
      : board.items.filter((i) => i.type === innerFilter);

  const otherBoards = allActiveBoards.filter((b) => b.id !== board.id);

  const startEditing = () => {
    setEditTitle(board.title);
    setEditDesc(board.description || '');
    setEditingMeta(true);
  };

  const saveMeta = (e: React.FormEvent) => {
    e.preventDefault();
    if (editTitle.trim()) {
      onRenameBoard(board.id, editTitle.trim(), editDesc.trim());
    }
    setEditingMeta(false);
  };

  const handleTaskSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskText.trim()) return;
    onAddTask(board.id, newTaskText.trim());
    setNewTaskText('');
  };

  const handleCopy = (id: string, value: string) => {
    navigator.clipboard?.writeText(value);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const shareUrl = `${window.location.origin}/?share=${board.id}`;

  const tabs: Array<{ id: InnerFilter; label: string }> = [
    { id: 'all', label: `All (${board.items.length})` },
    { id: 'image', label: 'Images' },
    { id: 'video', label: 'Videos' },
    { id: 'file', label: 'Files' },
    { id: 'link', label: 'Links' },
    { id: 'note', label: 'Notes' },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-900/40 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={board.title}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl max-h-[90vh] rounded-[26px] bg-white/95 backdrop-blur-2xl border border-white shadow-[0_30px_70px_-20px_rgba(30,27,46,0.38)] flex flex-col overflow-hidden"
      >
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-violet-100/80 flex items-start justify-between gap-4 bg-gradient-to-r from-[#FAF8FF] to-white">
          <div className="flex items-start gap-3 min-w-0 flex-1">
            <div className="w-10 h-10 rounded-2xl bg-violet-100/80 flex items-center justify-center shrink-0 mt-0.5">
              <BoardIcon icon={board.icon} className="w-5 h-5" />
            </div>

            {editingMeta ? (
              <form onSubmit={saveMeta} className="flex-1 space-y-2 max-w-lg">
                <input
                  type="text"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-xl border border-violet-300 text-sm font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-violet-400"
                  autoFocus
                />
                <input
                  type="text"
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  placeholder="คำอธิบายบอร์ด..."
                  className="w-full px-3 py-1.5 rounded-xl border border-slate-200 text-xs text-slate-600 focus:outline-none focus:ring-2 focus:ring-violet-400"
                />
                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    className="px-3 py-1 rounded-lg bg-[#7C3AED] text-white text-xs font-semibold hover:bg-violet-700"
                  >
                    บันทึก
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingMeta(false)}
                    className="px-3 py-1 rounded-lg bg-slate-100 text-slate-600 text-xs font-medium hover:bg-slate-200"
                  >
                    ยกเลิก
                  </button>
                </div>
              </form>
            ) : (
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-extrabold text-slate-800 truncate">
                    {board.title}
                  </h2>
                  <button
                    type="button"
                    onClick={startEditing}
                    title="แก้ไขชื่อบอร์ด"
                    className="p-1 rounded-lg text-slate-400 hover:text-violet-700 hover:bg-violet-50 transition-colors"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                </div>
                <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">
                  {board.description || `${board.items.length} items · ${board.updatedLabel}`}
                </p>
              </div>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {board.status === 'active' ? (
              <>
                <button
                  type="button"
                  onClick={() => onToggleShareBoard(board.id)}
                  title={
                    isCloudSignedIn
                      ? board.isPublic
                        ? 'กำลังแชร์สาธารณะ (คลิกเพื่อสลับ)'
                        : 'เปิดลิงก์แชร์สาธารณะให้เพื่อนดูได้'
                      : 'เข้าสู่ระบบ Cloud Sync เพื่อแชร์ลิงก์บอร์ด'
                  }
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
                    board.isPublic
                      ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                      : 'bg-violet-50 text-violet-700 hover:bg-violet-100'
                  }`}
                >
                  {board.isPublic ? <Globe className="w-3.5 h-3.5" /> : <Share2 className="w-3.5 h-3.5" />}
                  <span className="hidden sm:inline">
                    {board.isPublic ? 'แชร์อยู่' : 'แชร์ลิงก์'}
                  </span>
                </button>

                {board.isPublic && isCloudSignedIn && (
                  <button
                    type="button"
                    onClick={() => handleCopy('share-link', shareUrl)}
                    title="คัดลอกลิงก์แชร์บอร์ด"
                    className="p-2 rounded-xl bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition-colors"
                  >
                    {copiedId === 'share-link' ? (
                      <Check className="w-4 h-4" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => onToggleStar(board.id)}
                  title="ติดดาว"
                  className={`p-2 rounded-xl transition-colors ${
                    board.starred
                      ? 'bg-amber-50 text-amber-500'
                      : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700'
                  }`}
                >
                  <Star className={`w-4 h-4 ${board.starred ? 'fill-amber-400' : ''}`} />
                </button>
                <button
                  type="button"
                  onClick={() => onTogglePin(board.id)}
                  title="ปักหมุด"
                  className={`p-2 rounded-xl transition-colors ${
                    board.pinned
                      ? 'bg-violet-100 text-violet-700'
                      : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700'
                  }`}
                >
                  <Pin className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onArchiveBoard(board.id);
                    onClose();
                  }}
                  title="เก็บเข้า Archive"
                  className="p-2 rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
                >
                  <Archive className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onTrashBoard(board.id);
                    onClose();
                  }}
                  title="ย้ายไปถังขยะ"
                  className="p-2 rounded-xl text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onRestoreBoard(board.id);
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-violet-100 text-violet-700 text-xs font-semibold hover:bg-violet-200 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                กู้คืนบอร์ด
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close board modal"
              className="p-2 rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Active Public Share Link Banner */}
          {board.isPublic && isCloudSignedIn && (
            <div className="rounded-2xl bg-emerald-50/70 border border-emerald-200/80 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <Globe className="w-4 h-4 text-emerald-600 shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs font-bold text-emerald-800">
                    เปิดแชร์สาธารณะแล้ว (Read-Only Link)
                  </div>
                  <div className="text-[11px] font-mono text-emerald-700/80 truncate">
                    {shareUrl}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleCopy('share-banner', shareUrl)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white text-emerald-700 text-xs font-semibold shadow-2xs hover:bg-emerald-50 transition-colors whitespace-nowrap"
              >
                {copiedId === 'share-banner' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedId === 'share-banner' ? 'คัดลอกแล้ว' : 'คัดลอกลิงก์'}
              </button>
            </div>
          )}

          {/* Checklist Section */}
          <div className="rounded-2xl bg-[#FAF8FF] border border-violet-100/90 p-4">
            <div className="flex items-center justify-between gap-3 mb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-800">Checklist & Progress</h3>
                <p className="text-xs text-slate-500 tabular-nums">
                  ทำเสร็จแล้ว {completedTasks} จาก {board.tasks.length} รายการ ({progressPercent}%)
                </p>
              </div>
              <div className="w-32 h-2 rounded-full bg-violet-100 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#7C5DFA] to-[#6366F1] transition-all duration-300"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>

            {board.tasks.length > 0 && (
              <div className="space-y-2 mb-3">
                {board.tasks.map((task) => (
                  <div
                    key={task.id}
                    className="flex items-center justify-between gap-2 bg-white/90 px-3 py-2 rounded-xl border border-violet-100/60"
                  >
                    <button
                      type="button"
                      onClick={() => onToggleTask(board.id, task.id)}
                      className="flex items-center gap-2.5 text-left min-w-0 flex-1"
                    >
                      <span
                        className={`w-[18px] h-[18px] rounded-full flex items-center justify-center shrink-0 transition-all ${
                          task.completed
                            ? 'bg-[#7C5DFA] text-white'
                            : 'border-[1.5px] border-slate-300 bg-white'
                        }`}
                      >
                        {task.completed && <Check className="w-3 h-3 stroke-[3]" />}
                      </span>
                      <span
                        className={`text-sm truncate ${
                          task.completed
                            ? 'text-slate-400 line-through'
                            : 'text-slate-800 font-medium'
                        }`}
                      >
                        {task.text}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteTask(board.id, task.id)}
                      aria-label="Delete task"
                      className="p-1 rounded-lg text-slate-300 hover:text-rose-500 hover:bg-rose-50 transition-colors"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <form onSubmit={handleTaskSubmit} className="flex items-center gap-2">
              <input
                type="text"
                value={newTaskText}
                onChange={(e) => setNewTaskText(e.target.value)}
                placeholder="เพิ่มรายการ Checklist ใหม่..."
                className="flex-1 px-3.5 py-2 rounded-xl bg-white border border-violet-200/80 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-400"
              />
              <button
                type="submit"
                className="px-3.5 py-2 rounded-xl bg-[#7C3AED] text-white text-xs font-semibold hover:bg-violet-700 transition-colors whitespace-nowrap"
              >
                + เพิ่มงาน
              </button>
            </form>
          </div>

          {/* Saved Items Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1 p-1 rounded-xl bg-violet-50/90 overflow-x-auto max-w-full">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setInnerFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                    innerFilter === tab.id
                      ? 'bg-white text-violet-700 shadow-2xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => onOpenQuickAdd(board.id)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#7C5DFA] to-[#684AF2] text-white text-xs font-semibold shadow-sm hover:brightness-105 transition-all whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              เพิ่มไอเทมในบอร์ดนี้
            </button>
          </div>

          {/* Saved Items Grid */}
          {visibleItems.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-violet-200 p-10 text-center">
              <p className="text-sm font-semibold text-slate-700">ยังไม่มีไอเทมในหมวดนี้</p>
              <p className="text-xs text-slate-500 mt-1">
                กดปุ่ม "เพิ่มไอเทมในบอร์ดนี้" เพื่อเก็บลิงก์ รูปภาพ วิดีโอ ไฟล์ หรือโน้ตสำคัญ
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {visibleItems.map((item) => (
                <div
                  key={item.id}
                  className="rounded-2xl bg-white border border-violet-100/90 p-3.5 shadow-xs flex flex-col justify-between group/item hover:border-violet-300 transition-colors"
                >
                  <div
                    onClick={() => onPreviewItem(item, visibleItems, board.title)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onPreviewItem(item, visibleItems, board.title);
                      }
                    }}
                    className="cursor-pointer"
                  >
                    {(item.type === 'image' || item.type === 'video' || (item.type === 'link' && item.imageUrl)) && (
                      <div className="relative h-36 rounded-xl overflow-hidden mb-3">
                        <VisualTile
                          imageUrl={item.imageUrl}
                          scenicPreset={item.scenicPreset}
                          alt={item.title}
                          className="w-full h-full"
                        />
                        {item.type === 'video' && (
                          <div className="absolute inset-0 bg-slate-950/20 flex items-center justify-center">
                            <span className="w-9 h-9 rounded-full bg-slate-900/60 border border-white/80 text-white flex items-center justify-center group-hover/item:scale-105 transition-transform">
                              <Play className="w-3.5 h-3.5 fill-white ml-0.5" />
                            </span>
                            {item.duration && (
                              <span className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded bg-slate-950/75 text-white text-[10px] font-mono">
                                {item.duration}
                              </span>
                            )}
                          </div>
                        )}
                        <span className="absolute top-2 right-2 p-1.5 rounded-lg bg-slate-950/45 text-white opacity-0 group-hover/item:opacity-100 transition-opacity">
                          <Expand className="w-3.5 h-3.5" />
                        </span>
                      </div>
                    )}

                    {item.type === 'file' && (
                      <div className="h-24 rounded-xl bg-[#F4F1FF] flex flex-col items-center justify-center p-3 mb-3 text-center">
                        <FileText className="w-6 h-6 text-[#7C3AED] mb-1" />
                        <span className="text-xs font-bold text-slate-800 truncate w-full">
                          {item.fileName || item.title}
                        </span>
                        <span className="text-[11px] text-slate-400 tabular-nums">
                          {item.fileSizeMB ? `${item.fileSizeMB} MB` : 'File'}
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
                          Note · คลิกเพื่ออ่านเต็มจอ
                        </div>
                        <p className="text-xs text-slate-700 whitespace-pre-line line-clamp-3 leading-relaxed">
                          {item.content}
                        </p>
                      </div>
                    )}

                    <h4 className="text-sm font-bold text-slate-800 line-clamp-1 group-hover/item:text-violet-700 transition-colors">
                      {item.title}
                    </h4>
                    {item.subtitle && (
                      <p className="text-xs text-slate-500 mt-1 line-clamp-2">{item.subtitle}</p>
                    )}
                  </div>

                  {/* Tags row */}
                  {item.tags && item.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {item.tags.slice(0, 4).map((tag) => (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => {
                            onSelectTag(tag);
                            onClose();
                          }}
                          className="inline-flex items-center text-[11px] font-semibold text-violet-600 hover:text-violet-800 hover:underline"
                        >
                          <Hash className="w-2.5 h-2.5" />
                          {tag}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Move item selector if active */}
                  {movingItemId === item.id && otherBoards.length > 0 && (
                    <div className="mt-2.5 p-2 rounded-xl bg-violet-50/80 border border-violet-100 space-y-1.5">
                      <div className="text-[11px] font-semibold text-violet-700">
                        ย้ายไปเก็บที่บอร์ด:
                      </div>
                      <select
                        defaultValue=""
                        onChange={(e) => {
                          if (e.target.value) {
                            onMoveItem(board.id, e.target.value, item);
                            setMovingItemId(null);
                          }
                        }}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-violet-200 text-xs text-slate-700 focus:outline-none"
                      >
                        <option value="" disabled>
                          เลือกบอร์ดปลายทาง...
                        </option>
                        {otherBoards.map((ob) => (
                          <option key={ob.id} value={ob.id}>
                            {ob.title}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                    <span className="text-[11px] text-slate-400 capitalize">{item.type}</span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onPreviewItem(item, visibleItems, board.title)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-violet-700 hover:bg-violet-50"
                        title="เปิดพรีวิวเต็มจอ"
                      >
                        <Expand className="w-3.5 h-3.5" />
                      </button>

                      {otherBoards.length > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            setMovingItemId((prev) => (prev === item.id ? null : item.id))
                          }
                          className={`p-1.5 rounded-lg transition-colors ${
                            movingItemId === item.id
                              ? 'bg-violet-100 text-violet-700'
                              : 'text-slate-400 hover:text-violet-700 hover:bg-violet-50'
                          }`}
                          title="ย้ายไปบอร์ดอื่น"
                        >
                          <ArrowRightLeft className="w-3.5 h-3.5" />
                        </button>
                      )}

                      {item.url && /^https?:\/\//i.test(item.url) && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleCopy(item.id, item.url!)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-violet-700 hover:bg-violet-50"
                            title="คัดลอกลิงก์"
                          >
                            {copiedId === item.id ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                          <a
                            href={item.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-violet-700 hover:bg-violet-50"
                            title="เปิดลิงก์"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => onDeleteItem(board.id, item.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                        title="ลบไอเทม"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
