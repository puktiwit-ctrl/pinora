import React, { useEffect, useRef, useState } from 'react';
import {
  Archive,
  Check,
  ChevronRight,
  FileArchive,
  FolderOpen,
  Globe,
  GripVertical,
  MoreHorizontal,
  Pin,
  Play,
  Plus,
  RotateCcw,
  Star,
  Trash2,
  Video,
} from 'lucide-react';
import { Board } from '../types/pinora';
import { BoardIcon } from './BoardIcon';
import { VisualTile } from './VisualTile';

interface BoardCardProps {
  board: Board;
  draggableBoard?: boolean;
  onDragStartBoard?: (boardId: string) => void;
  onDropOnBoard?: (targetBoardId: string) => void;
  onOpenBoard: (boardId: string) => void;
  onQuickAddItem: (boardId: string) => void;
  onToggleTask: (boardId: string, taskId: string) => void;
  onTogglePin: (boardId: string) => void;
  onToggleStar: (boardId: string) => void;
  onArchiveBoard: (boardId: string) => void;
  onTrashBoard: (boardId: string) => void;
  onRestoreBoard: (boardId: string) => void;
  onDeleteForever: (boardId: string) => void;
}

export const BoardCard: React.FC<BoardCardProps> = ({
  board,
  draggableBoard = false,
  onDragStartBoard,
  onDropOnBoard,
  onOpenBoard,
  onQuickAddItem,
  onToggleTask,
  onTogglePin,
  onToggleStar,
  onArchiveBoard,
  onTrashBoard,
  onRestoreBoard,
  onDeleteForever,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    if (menuOpen) {
      document.addEventListener('mousedown', handleOutside);
    }
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [menuOpen]);

  const totalCount = board.items.length + board.tasks.length;
  const completedTasks = board.tasks.filter((t) => t.completed).length;
  const progressPercent =
    board.tasks.length > 0 ? Math.round((completedTasks / board.tasks.length) * 100) : 0;

  const visualItems = board.items.filter(
    (item) => item.imageUrl || item.scenicPreset
  );
  const fileItem = board.items.find((item) => item.type === 'file');

  const renderChecklist = (maxItems = 4) => {
    if (board.tasks.length === 0) return null;
    const shownTasks = board.tasks.slice(0, maxItems);

    return (
      <div className="space-y-2 mt-2.5">
        {shownTasks.map((task) => (
          <button
            key={task.id}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleTask(board.id, task.id);
            }}
            className="w-full flex items-center gap-2.5 text-left group py-0.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
          >
            <span
              className={`w-[18px] h-[18px] rounded-full flex items-center justify-center shrink-0 transition-all ${
                task.completed
                  ? 'bg-[#7C5DFA] text-white shadow-[0_2px_8px_-2px_rgba(124,93,250,0.65)]'
                  : 'border-[1.5px] border-slate-300 bg-white group-hover:border-violet-400'
              }`}
            >
              {task.completed && <Check className="w-3 h-3 stroke-[3]" />}
            </span>
            <span
              className={`text-[13px] leading-snug truncate transition-colors ${
                task.completed
                  ? 'text-slate-500 line-through decoration-violet-300'
                  : 'text-slate-700 font-medium group-hover:text-slate-900'
              }`}
            >
              {task.text}
            </span>
          </button>
        ))}
      </div>
    );
  };

  const renderProgressBar = () => {
    if (board.tasks.length === 0) return null;
    return (
      <div className="mt-3.5 flex items-center gap-3">
        <div className="flex-1 h-[6px] rounded-full bg-violet-100/90 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#7C5DFA] to-[#6366F1] transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
        <span className="text-[12px] font-bold text-slate-700 tabular-nums shrink-0">
          {progressPercent}%
        </span>
      </div>
    );
  };

  const renderFooter = () => {
    const hasFooter =
      (board.collaborators && board.collaborators.length > 0) ||
      board.pinned ||
      board.starred ||
      board.status !== 'active';

    if (!hasFooter) return null;

    return (
      <div className="mt-3.5 pt-2.5 border-t border-slate-100/90 flex items-center justify-between gap-2">
        <div className="flex items-center -space-x-1.5">
          {board.collaborators?.map((col) =>
            col.avatar ? (
              <img
                key={col.id}
                src={col.avatar}
                alt={col.name}
                referrerPolicy="no-referrer"
                className="w-6 h-6 rounded-full object-cover ring-2 ring-white"
              />
            ) : (
              <span
                key={col.id}
                title={col.name}
                className={`w-6 h-6 rounded-full ${col.bgClass} text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-white`}
              >
                {col.initials}
              </span>
            )
          )}
          {board.extraCollaborators && board.extraCollaborators > 0 && (
            <span className="w-6 h-6 rounded-full bg-violet-100 text-violet-700 text-[10px] font-bold flex items-center justify-center ring-2 ring-white tabular-nums">
              +{board.extraCollaborators}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1">
          {board.status !== 'active' ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onRestoreBoard(board.id);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-violet-50 text-violet-700 text-xs font-semibold hover:bg-violet-100 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              กู้คืน
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleStar(board.id);
                }}
                aria-label={board.starred ? 'Remove star' : 'Star board'}
                className={`p-1.5 rounded-lg transition-colors ${
                  board.starred
                    ? 'text-amber-500 hover:bg-amber-50'
                    : 'text-slate-300 hover:text-amber-400 hover:bg-slate-50'
                }`}
              >
                <Star className={`w-4 h-4 ${board.starred ? 'fill-amber-400' : ''}`} />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onTogglePin(board.id);
                }}
                aria-label={board.pinned ? 'Unpin board' : 'Pin board'}
                className={`p-1.5 rounded-lg transition-colors ${
                  board.pinned
                    ? 'text-indigo-700 hover:bg-violet-50'
                    : 'text-slate-300 hover:text-violet-600 hover:bg-slate-50'
                }`}
              >
                <Pin className={`w-3.5 h-3.5 ${board.pinned ? 'fill-indigo-700/80' : ''}`} />
              </button>
            </>
          )}
        </div>
      </div>
    );
  };

  return (
    <article
      draggable={draggableBoard}
      onDragStart={(e) => {
        if (!draggableBoard) return;
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/pinora-board', board.id);
        onDragStartBoard?.(board.id);
      }}
      onDragOver={(e) => {
        if (!draggableBoard) return;
        e.preventDefault();
        if (!dragOver) setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => {
        if (!draggableBoard) return;
        e.preventDefault();
        setDragOver(false);
        onDropOnBoard?.(board.id);
      }}
      onClick={() => onOpenBoard(board.id)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onOpenBoard(board.id);
        }
      }}
      className={`glass-card glass-card-hover rounded-[22px] p-4 flex flex-col text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 relative group/card ${
        dragOver ? 'ring-2 ring-[#7C3AED] scale-[1.01] bg-violet-50/70' : ''
      }`}
    >
      {/* Card Header */}
      <div className="flex items-start justify-between gap-2 mb-3">
        <div className="flex items-center gap-2.5 min-w-0">
          {board.layout === 'featured' && board.thumbnailImage ? (
            <img
              src={board.thumbnailImage}
              alt=""
              referrerPolicy="no-referrer"
              className="w-10 h-10 rounded-xl object-cover shrink-0 ring-1 ring-violet-100"
            />
          ) : (
            <div className="w-8 h-8 rounded-xl bg-violet-50/90 flex items-center justify-center shrink-0">
              <BoardIcon icon={board.icon} className="w-[18px] h-[18px]" />
            </div>
          )}

          <div className="min-w-0">
            <div className="flex items-center gap-1.5 min-w-0">
              {board.layout === 'featured' && (
                <BoardIcon icon={board.icon} className="w-4 h-4" />
              )}
              <h2 className="text-[15px] font-bold text-slate-800 truncate leading-snug group-hover/card:text-violet-700 transition-colors">
                {board.title}
              </h2>
              {board.isPublic && (
                <span title="แชร์ผ่านลิงก์สาธารณะแล้ว" className="text-emerald-600 shrink-0">
                  <Globe className="w-3.5 h-3.5" />
                </span>
              )}
            </div>
            <div className="text-[11.5px] text-slate-400 font-medium flex items-center gap-1.5 mt-0.5 tabular-nums">
              <span>{totalCount} items</span>
              <span aria-hidden="true">·</span>
              <span className="truncate">{board.updatedLabel}</span>
            </div>
          </div>
        </div>

        {/* Drag Grip + Context Menu Button */}
        <div className="flex items-center gap-0.5 shrink-0" ref={menuRef}>
          {draggableBoard && (
            <span
              title="ลากเพื่อสลับตำแหน่งบอร์ด"
              className="p-1 rounded-lg text-slate-300 opacity-0 group-hover/card:opacity-100 hover:text-violet-600 cursor-grab active:cursor-grabbing transition-opacity"
            >
              <GripVertical className="w-3.5 h-3.5" />
            </span>
          )}
          <div className="relative">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setMenuOpen((prev) => !prev);
              }}
              aria-label={`Options for ${board.title}`}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-violet-50 transition-colors"
            >
              <MoreHorizontal className="w-4 h-4" />
            </button>

          {menuOpen && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="absolute right-0 mt-1.5 w-48 rounded-2xl bg-white/98 backdrop-blur-xl border border-violet-100 shadow-[0_18px_40px_-14px_rgba(30,27,46,0.25)] p-1.5 z-40"
            >
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onOpenBoard(board.id);
                }}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-slate-700 hover:bg-violet-50 hover:text-violet-700 transition-colors"
              >
                <FolderOpen className="w-3.5 h-3.5" />
                เปิดบอร์ดนี้
              </button>
              {board.status === 'active' && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onQuickAddItem(board.id);
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-slate-700 hover:bg-violet-50 hover:text-violet-700 transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    บันทึกไอเทมใหม่
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onTogglePin(board.id);
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-slate-700 hover:bg-violet-50 hover:text-violet-700 transition-colors"
                  >
                    <Pin className="w-3.5 h-3.5" />
                    {board.pinned ? 'เลิกปักหมุด' : 'ปักหมุดไว้บนสุด'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onArchiveBoard(board.id);
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-slate-700 hover:bg-violet-50 hover:text-violet-700 transition-colors"
                  >
                    <Archive className="w-3.5 h-3.5" />
                    เก็บเข้า Archive
                  </button>
                  <div className="my-1 border-t border-slate-100" />
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onTrashBoard(board.id);
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-rose-600 hover:bg-rose-50 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    ย้ายไปถังขยะ
                  </button>
                </>
              )}
              {board.status !== 'active' && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onRestoreBoard(board.id);
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-violet-700 hover:bg-violet-50 transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    กู้คืนบอร์ด
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onDeleteForever(board.id);
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-rose-600 hover:bg-rose-50 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    ลบถาวร
                  </button>
                </>
              )}
            </div>
          )}
          </div>
        </div>
      </div>

      {/* Layout 1: Featured Hero Cover + Progress + Checklist (Game Dev Ideas) */}
      {board.layout === 'featured' && (
        <>
          <div className="relative h-[168px] rounded-[16px] overflow-hidden">
            <VisualTile
              imageUrl={board.coverImage || visualItems[0]?.imageUrl}
              scenicPreset={visualItems[0]?.scenicPreset}
              alt={board.title}
              className="w-full h-full"
              imgClassName="w-full h-full object-cover group-hover/card:scale-[1.03] transition-transform duration-300"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-900/25 to-transparent" />
            <div className="absolute inset-x-3.5 bottom-3 flex items-end justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[17px] font-extrabold text-white leading-tight drop-shadow-xs truncate">
                  {board.coverHeadline || board.title}
                </div>
                <div className="text-[11.5px] font-medium text-white/85 truncate mt-0.5">
                  {board.coverSubtitle || board.description}
                </div>
              </div>
              <span className="w-7 h-7 rounded-full bg-white/20 backdrop-blur-md border border-white/40 text-white flex items-center justify-center shrink-0">
                <ChevronRight className="w-4 h-4" />
              </span>
            </div>
          </div>
          {renderProgressBar()}
          {renderChecklist(3)}
        </>
      )}

      {/* Layout 2: 2x2 Photo Collage (Travel Bucket List) */}
      {board.layout === 'collage-grid' && (
        <>
          <div className="grid grid-cols-2 gap-2">
            {visualItems.slice(0, 4).map((item, idx) => (
              <div
                key={item.id}
                className={`rounded-[14px] overflow-hidden ${
                  idx < 2 ? 'h-[118px]' : 'h-[94px]'
                }`}
              >
                <VisualTile
                  imageUrl={item.imageUrl}
                  scenicPreset={item.scenicPreset}
                  alt={item.title}
                  className="w-full h-full"
                  imgClassName="w-full h-full object-cover group-hover/card:scale-[1.04] transition-transform duration-300"
                />
              </div>
            ))}
          </div>
          {board.tasks.length > 0 && (
            <div className="mt-2 pt-2 border-t border-slate-100/80">
              {renderChecklist(2)}
            </div>
          )}
        </>
      )}

      {/* Layout 3: Video Cover + Title + Progress + Checklist (Study & Learn) */}
      {board.layout === 'video' && (
        <>
          <div className="relative h-[142px] rounded-[16px] overflow-hidden">
            <VisualTile
              imageUrl={board.coverImage || visualItems[0]?.imageUrl}
              scenicPreset={visualItems[0]?.scenicPreset}
              alt={board.featuredTitle || board.title}
              className="w-full h-full"
              imgClassName="w-full h-full object-cover group-hover/card:scale-[1.03] transition-transform duration-300"
            />
            <div className="absolute inset-0 bg-slate-950/25 flex items-center justify-center">
              <span className="w-11 h-11 rounded-full bg-slate-900/55 backdrop-blur-md border-2 border-white/85 text-white flex items-center justify-center shadow-lg group-hover/card:scale-105 transition-transform">
                <Play className="w-4 h-4 fill-white ml-0.5" />
              </span>
            </div>
            <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded-md bg-slate-950/75 text-white text-[11px] font-mono font-medium tabular-nums">
              {board.videoDuration || '12:34'}
            </span>
          </div>
          <div className="mt-3 text-[14.5px] font-bold text-slate-800 truncate">
            {board.featuredTitle || board.items[0]?.title || board.title}
          </div>
          {renderProgressBar()}
          {renderChecklist(3)}
        </>
      )}

      {/* Layout 4: Clean Cover + Progress + Checklist (Work Project / Default New Board) */}
      {board.layout === 'cover' && (
        <>
          {(board.coverImage || visualItems[0]) && (
            <div className="relative h-[148px] rounded-[16px] overflow-hidden">
              <VisualTile
                imageUrl={board.coverImage || visualItems[0]?.imageUrl}
                scenicPreset={visualItems[0]?.scenicPreset}
                alt={board.title}
                className="w-full h-full"
                imgClassName="w-full h-full object-cover group-hover/card:scale-[1.03] transition-transform duration-300"
              />
            </div>
          )}
          {!board.coverImage && !visualItems[0] && board.description && (
            <p className="text-[13px] text-slate-600 leading-relaxed bg-violet-50/50 rounded-xl p-3">
              {board.description}
            </p>
          )}
          {renderProgressBar()}
          {renderChecklist(3)}
        </>
      )}

      {/* Layout 5: Asymmetric Collage (Ideas & Inspiration) */}
      {board.layout === 'collage-asym' && (
        <div className="grid grid-cols-12 gap-2 h-[196px]">
          <div className="col-span-7 h-full rounded-[15px] overflow-hidden">
            <VisualTile
              imageUrl={visualItems[0]?.imageUrl}
              scenicPreset={visualItems[0]?.scenicPreset}
              alt={visualItems[0]?.title || board.title}
              className="w-full h-full"
              imgClassName="w-full h-full object-cover group-hover/card:scale-[1.03] transition-transform duration-300"
            />
          </div>
          <div className="col-span-5 grid grid-rows-2 gap-2 h-full">
            <div className="rounded-[13px] overflow-hidden h-full">
              <VisualTile
                imageUrl={visualItems[1]?.imageUrl}
                scenicPreset={visualItems[1]?.scenicPreset}
                alt={visualItems[1]?.title || 'Inspiration'}
                className="w-full h-full"
              />
            </div>
            <div className="relative rounded-[13px] overflow-hidden h-full">
              <VisualTile
                imageUrl={visualItems[2]?.imageUrl}
                scenicPreset={visualItems[2]?.scenicPreset}
                alt={visualItems[2]?.title || 'More ideas'}
                className="w-full h-full"
              />
              {board.items.length > 3 && (
                <div className="absolute inset-0 bg-slate-950/45 flex items-center justify-center">
                  <span className="text-sm font-bold text-white tabular-nums">
                    +{board.items.length - 3}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Layout 6: Mixed Media + File Tile (Media Collection) */}
      {board.layout === 'media-mix' && (
        <div className="grid grid-cols-2 gap-2">
          {/* Video Tile */}
          <div className="relative h-[94px] rounded-[14px] overflow-hidden">
            <VisualTile
              imageUrl={visualItems[0]?.imageUrl}
              scenicPreset={visualItems[0]?.scenicPreset || 'alpine-lake'}
              alt={visualItems[0]?.title || 'Video clip'}
              className="w-full h-full"
            />
            <div className="absolute inset-x-2 bottom-1.5 flex items-center justify-between text-white drop-shadow-xs">
              <Video className="w-3.5 h-3.5" />
              <span className="px-1.5 py-0.5 rounded bg-slate-950/65 text-[10px] font-mono tabular-nums">
                {visualItems[0]?.duration || '0:45'}
              </span>
            </div>
          </div>

          {/* File Card Tile */}
          <div className="h-[94px] rounded-[14px] bg-[#F4F1FF] border border-violet-100/90 flex flex-col items-center justify-center p-2.5 text-center">
            <div className="w-8 h-8 rounded-xl bg-white shadow-xs flex items-center justify-center text-[#7C3AED] mb-1.5">
              <FileArchive className="w-4 h-4" />
            </div>
            <div className="text-[12px] font-bold text-slate-800 truncate w-full">
              {fileItem?.fileName || 'Project.zip'}
            </div>
            <div className="text-[10.5px] font-medium text-slate-400 tabular-nums">
              {fileItem?.fileSizeMB ? `${fileItem.fileSizeMB} MB` : '24 MB'}
            </div>
          </div>

          {/* Bottom 2 visual media tiles */}
          <div className="h-[88px] rounded-[14px] overflow-hidden">
            <VisualTile
              imageUrl={visualItems[1]?.imageUrl}
              scenicPreset={visualItems[1]?.scenicPreset || 'sunset-clouds'}
              alt={visualItems[1]?.title || 'Sunset media'}
              className="w-full h-full"
            />
          </div>
          <div className="h-[88px] rounded-[14px] overflow-hidden">
            <VisualTile
              imageUrl={visualItems[2]?.imageUrl}
              scenicPreset={visualItems[2]?.scenicPreset || 'cosmic-orb'}
              alt={visualItems[2]?.title || 'Cosmic media'}
              className="w-full h-full"
            />
          </div>
        </div>
      )}

      {/* Layout 7: Personal Lifestyle Checklist + Portrait Artwork (Personal Life) */}
      {board.layout === 'lifestyle' && (
        <div className="grid grid-cols-12 gap-2 items-end pt-1">
          <div className="col-span-7 pb-1">
            {renderChecklist(4)}
            {board.tasks.length > 0 && (
              <div className="mt-3 text-[11.5px] font-semibold text-violet-600 tabular-nums">
                {completedTasks}/{board.tasks.length} completed ({progressPercent}%)
              </div>
            )}
          </div>
          <div className="col-span-5 h-[164px] rounded-[16px] overflow-hidden">
            <VisualTile
              imageUrl={board.coverImage}
              alt={board.title}
              className="w-full h-full"
              imgClassName="w-full h-full object-cover object-top group-hover/card:scale-[1.04] transition-transform duration-300"
            />
          </div>
        </div>
      )}

      {renderFooter()}
    </article>
  );
};
