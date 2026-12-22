import React, { useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  Expand,
  ExternalLink,
  FileText,
  Hash,
  Image as ImageIcon,
  Link2,
  Play,
  Plus,
  StickyNote,
  Trash2,
  Video,
} from 'lucide-react';
import { Board, QuickFilter, SavedItem } from '../types/pinora';
import { VisualTile } from './VisualTile';

interface FilteredItemsViewProps {
  activeFilter: QuickFilter;
  selectedTag: string | null;
  searchQuery: string;
  boards: Board[];
  onResetFilter: () => void;
  onSelectTag: (tag: string | null) => void;
  onOpenBoard: (boardId: string) => void;
  onPreviewItem: (item: SavedItem, siblings: SavedItem[], boardTitle: string) => void;
  onToggleTask: (boardId: string, taskId: string) => void;
  onDeleteItem: (boardId: string, itemId: string) => void;
  onOpenUniversalSave: () => void;
}

const FILTER_TITLES: Record<QuickFilter, { label: string; subtitle: string }> = {
  all: { label: 'All Items', subtitle: 'รายการทั้งหมดที่บันทึกไว้ใน Pinora' },
  image: { label: 'Images', subtitle: 'คลังรูปภาพ มู้ดบอร์ด และภาพอ้างอิงทั้งหมด' },
  video: { label: 'Videos', subtitle: 'วิดีโอเรียน คลิป B-roll และลิงก์วิดีโอที่เก็บไว้' },
  file: { label: 'Files', subtitle: 'เอกสาร PDF, ไฟล์โปรเจกต์ และไฟล์แนบทั้งหมด' },
  link: { label: 'Links', subtitle: 'บุ๊กมาร์กเว็บ บทความ และเครื่องมือสำคัญ' },
  task: { label: 'Tasks', subtitle: 'Checklist และงานทั้งหมดจากทุกบอร์ด' },
};

export const FilteredItemsView: React.FC<FilteredItemsViewProps> = ({
  activeFilter,
  selectedTag,
  searchQuery,
  boards,
  onResetFilter,
  onSelectTag,
  onOpenBoard,
  onPreviewItem,
  onToggleTask,
  onDeleteItem,
  onOpenUniversalSave,
}) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const query = searchQuery.trim().toLowerCase().replace(/^#+/, '');

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1600);
  };

  // Tasks Filter View (when not filtering by hashtag)
  if (activeFilter === 'task' && !selectedTag) {
    const allTasks = boards.flatMap((board) =>
      board.tasks
        .filter(
          (t) =>
            !query ||
            t.text.toLowerCase().includes(query) ||
            board.title.toLowerCase().includes(query)
        )
        .map((task) => ({ task, board }))
    );

    const doneCount = allTasks.filter((t) => t.task.completed).length;

    return (
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onResetFilter}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-violet-700 hover:text-violet-900 bg-violet-100/80 hover:bg-violet-100 px-3 py-1.5 rounded-xl transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                กลับหน้าบอร์ด
              </button>
              <span className="text-xs text-slate-500 tabular-nums">
                เสร็จแล้ว {doneCount} / {allTasks.length} งาน
              </span>
            </div>
            <h2 className="text-xl font-bold text-slate-800 mt-2">{FILTER_TITLES.task.label}</h2>
            <p className="text-xs text-slate-500">{FILTER_TITLES.task.subtitle}</p>
          </div>

          <button
            type="button"
            onClick={onOpenUniversalSave}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#7C5DFA] to-[#684AF2] text-white text-xs font-semibold shadow-sm hover:brightness-105 transition-all whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            เพิ่มงานใหม่
          </button>
        </div>

        {allTasks.length === 0 ? (
          <div className="glass-card rounded-[22px] p-12 text-center">
            <p className="text-sm font-semibold text-slate-700">ไม่พบรายการงานที่ตรงกับเงื่อนไข</p>
            <p className="text-xs text-slate-500 mt-1">ลองเพิ่ม Checklist ใหม่หรือล้างคำค้นหา</p>
          </div>
        ) : (
          <div className="glass-card rounded-[22px] divide-y divide-slate-100 overflow-hidden">
            {allTasks.map(({ task, board }) => (
              <div
                key={task.id}
                className="flex items-center justify-between gap-4 px-5 py-3.5 hover:bg-violet-50/40 transition-colors"
              >
                <button
                  type="button"
                  onClick={() => onToggleTask(board.id, task.id)}
                  className="flex items-center gap-3 text-left min-w-0 flex-1"
                >
                  <span
                    className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 transition-all ${
                      task.completed
                        ? 'bg-[#7C5DFA] text-white'
                        : 'border-[1.5px] border-slate-300 bg-white'
                    }`}
                  >
                    {task.completed && <Check className="w-3.5 h-3.5 stroke-[3]" />}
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
                  onClick={() => onOpenBoard(board.id)}
                  className="text-xs font-medium text-violet-600 hover:text-violet-800 hover:underline whitespace-nowrap shrink-0"
                >
                  {board.title}
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    );
  }

  // Media / Links / Files / Notes / #Tag Filter View
  const matchedItems: Array<{ item: SavedItem; board: Board }> = boards.flatMap((board) =>
    board.items
      .filter((item) => {
        const matchesType =
          selectedTag || activeFilter === 'all' ? true : item.type === activeFilter;
        const matchesTag =
          !selectedTag || (item.tags || []).some((t) => t.toLowerCase() === selectedTag.toLowerCase());
        const matchesQuery =
          !query ||
          item.title.toLowerCase().includes(query) ||
          (item.subtitle && item.subtitle.toLowerCase().includes(query)) ||
          (item.content && item.content.toLowerCase().includes(query)) ||
          (item.url && item.url.toLowerCase().includes(query)) ||
          (item.fileName && item.fileName.toLowerCase().includes(query)) ||
          (item.tags || []).some((t) => t.toLowerCase().includes(query)) ||
          board.title.toLowerCase().includes(query);
        return matchesType && matchesTag && matchesQuery;
      })
      .map((item) => ({ item, board }))
  );

  const flatSiblings = matchedItems.map((m) => m.item);
  const meta = FILTER_TITLES[activeFilter];

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onResetFilter}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-violet-700 hover:text-violet-900 bg-violet-100/80 hover:bg-violet-100 px-3 py-1.5 rounded-xl transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              กลับหน้าบอร์ด
            </button>
            <span className="text-xs text-slate-500 tabular-nums">
              {matchedItems.length} รายการ
            </span>
          </div>
          <h2 className="text-xl font-bold text-slate-800 mt-2 flex items-center gap-1.5">
            {selectedTag ? (
              <>
                <Hash className="w-5 h-5 text-violet-600" />
                <span>{selectedTag}</span>
              </>
            ) : (
              meta.label
            )}
          </h2>
          <p className="text-xs text-slate-500">
            {selectedTag
              ? `ไอเทมทั้งหมดที่ติดแท็ก #${selectedTag} จากทุกบอร์ด`
              : meta.subtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenUniversalSave}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#7C5DFA] to-[#684AF2] text-white text-xs font-semibold shadow-sm hover:brightness-105 transition-all whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          บันทึกไอเทมใหม่
        </button>
      </div>

      {matchedItems.length === 0 ? (
        <div className="glass-card rounded-[22px] p-12 text-center">
          <p className="text-sm font-semibold text-slate-700">ยังไม่มีรายการในหมวดนี้</p>
          <p className="text-xs text-slate-500 mt-1">
            กดปุ่ม "บันทึกไอเทมใหม่" หรือวางไฟล์/ลิงก์ลงใน Pinora ได้ทันที
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {matchedItems.map(({ item, board }) => (
            <div
              key={item.id}
              className="glass-card glass-card-hover rounded-[20px] p-3.5 flex flex-col justify-between group/item"
            >
              <div
                onClick={() => onPreviewItem(item, flatSiblings, board.title)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onPreviewItem(item, flatSiblings, board.title);
                  }
                }}
                className="cursor-pointer"
              >
                {(item.type === 'image' || item.type === 'video' || (item.type === 'link' && item.imageUrl)) && (
                  <div className="relative h-40 rounded-[14px] overflow-hidden mb-3">
                    <VisualTile
                      imageUrl={item.imageUrl}
                      scenicPreset={item.scenicPreset}
                      alt={item.title}
                      className="w-full h-full"
                    />
                    {item.type === 'video' && (
                      <>
                        <div className="absolute inset-0 bg-slate-950/20 flex items-center justify-center">
                          <span className="w-10 h-10 rounded-full bg-slate-900/55 backdrop-blur-sm border border-white/80 text-white flex items-center justify-center group-hover/item:scale-105 transition-transform">
                            <Play className="w-4 h-4 fill-white ml-0.5" />
                          </span>
                        </div>
                        {item.duration && (
                          <span className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded bg-slate-950/75 text-white text-[10px] font-mono tabular-nums">
                            {item.duration}
                          </span>
                        )}
                      </>
                    )}
                    <span className="absolute top-2 right-2 p-1.5 rounded-lg bg-slate-950/45 text-white opacity-0 group-hover/item:opacity-100 transition-opacity">
                      <Expand className="w-3.5 h-3.5" />
                    </span>
                  </div>
                )}

                {item.type === 'file' && (
                  <div className="h-28 rounded-[14px] bg-[#F4F1FF] border border-violet-100 flex flex-col items-center justify-center p-3 mb-3 text-center">
                    <FileText className="w-7 h-7 text-[#7C3AED] mb-1.5" />
                    <span className="text-xs font-bold text-slate-800 truncate w-full">
                      {item.fileName || item.title}
                    </span>
                    <span className="text-[11px] text-slate-400 tabular-nums mt-0.5">
                      {item.fileSizeMB ? `${item.fileSizeMB} MB` : 'Document'}
                    </span>
                  </div>
                )}

                {item.type === 'link' && !item.imageUrl && (
                  <div className="rounded-[14px] bg-violet-50/60 border border-violet-100/80 p-3 mb-3 flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-white flex items-center justify-center text-violet-600 shrink-0 shadow-2xs">
                      <Link2 className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-violet-700 truncate">
                        {item.domain || item.url}
                      </div>
                      <div className="text-[11px] text-slate-400 truncate">{item.url}</div>
                    </div>
                  </div>
                )}

                {item.type === 'note' && (
                  <div className="rounded-[14px] bg-amber-50/70 border border-amber-100 p-3 mb-3">
                    <div className="flex items-center gap-1.5 text-amber-700 text-xs font-semibold mb-1">
                      <StickyNote className="w-3.5 h-3.5" />
                      Note
                    </div>
                    <p className="text-xs text-slate-700 whitespace-pre-line line-clamp-4 leading-relaxed">
                      {item.content}
                    </p>
                  </div>
                )}

                <h3 className="text-sm font-bold text-slate-800 line-clamp-1 group-hover/item:text-violet-700 transition-colors">
                  {item.title}
                </h3>
                {item.subtitle && (
                  <p className="text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                    {item.subtitle}
                  </p>
                )}
              </div>

              {/* Clickable #Tags */}
              {item.tags && item.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {item.tags.slice(0, 4).map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => onSelectTag(tag)}
                      className="inline-flex items-center text-[11px] font-semibold text-violet-600 hover:text-violet-800 hover:underline"
                    >
                      <Hash className="w-2.5 h-2.5" />
                      {tag}
                    </button>
                  ))}
                </div>
              )}

              <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onOpenBoard(board.id)}
                  className="text-[11.5px] font-semibold text-violet-600 hover:text-violet-800 truncate flex items-center gap-1"
                >
                  {item.type === 'image' && <ImageIcon className="w-3 h-3 shrink-0" />}
                  {item.type === 'video' && <Video className="w-3 h-3 shrink-0" />}
                  <span className="truncate">{board.title}</span>
                </button>

                <div className="flex items-center gap-1 shrink-0">
                  {item.url && /^https?:\/\//i.test(item.url) && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleCopy(item.id, item.url!)}
                        title="Copy URL"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-violet-700 hover:bg-violet-50 transition-colors"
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
                        title="Open link"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-violet-700 hover:bg-violet-50 transition-colors"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => onDeleteItem(board.id, item.id)}
                    title="Delete item"
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};
