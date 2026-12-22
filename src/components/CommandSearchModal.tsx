import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckSquare,
  CornerDownLeft,
  FileText,
  FolderPlus,
  Image as ImageIcon,
  Link2,
  Plus,
  Search,
  StickyNote,
  Video,
  X,
} from 'lucide-react';
import { Board } from '../types/pinora';
import { BoardIcon } from './BoardIcon';

interface CommandSearchModalProps {
  open: boolean;
  boards: Board[];
  initialQuery?: string;
  onClose: () => void;
  onSelectBoard: (boardId: string) => void;
  onToggleTask: (boardId: string, taskId: string) => void;
  onCreateBoard: () => void;
  onUniversalSave: () => void;
}

interface SearchHit {
  id: string;
  kind: 'board' | 'item' | 'task' | 'action';
  title: string;
  subtitle: string;
  boardId?: string;
  taskId?: string;
  itemType?: string;
  completed?: boolean;
  onExecute: () => void;
}

export const CommandSearchModal: React.FC<CommandSearchModalProps> = ({
  open,
  boards,
  initialQuery = '',
  onClose,
  onSelectBoard,
  onToggleTask,
  onCreateBoard,
  onUniversalSave,
}) => {
  const [query, setQuery] = useState(initialQuery);
  const [selectedIndex, setSelectedIndex] = useState(0);

  useEffect(() => {
    if (open) {
      setQuery(initialQuery);
      setSelectedIndex(0);
    }
  }, [open, initialQuery]);

  const activeBoards = useMemo(
    () => boards.filter((b) => b.status === 'active'),
    [boards]
  );

  const results = useMemo<SearchHit[]>(() => {
    const q = query.trim().toLowerCase();
    const hits: SearchHit[] = [];

    // Boards
    activeBoards.forEach((b) => {
      if (
        !q ||
        b.title.toLowerCase().includes(q) ||
        (b.description && b.description.toLowerCase().includes(q))
      ) {
        hits.push({
          id: `board-${b.id}`,
          kind: 'board',
          title: b.title,
          subtitle: `${b.items.length + b.tasks.length} items · ${b.updatedLabel}`,
          boardId: b.id,
          onExecute: () => {
            onSelectBoard(b.id);
            onClose();
          },
        });
      }
    });

    // Saved Items
    const cleanQ = q.replace(/^#+/, '');
    activeBoards.forEach((b) => {
      b.items.forEach((item) => {
        if (
          !cleanQ ||
          item.title.toLowerCase().includes(cleanQ) ||
          (item.subtitle && item.subtitle.toLowerCase().includes(cleanQ)) ||
          (item.content && item.content.toLowerCase().includes(cleanQ)) ||
          (item.url && item.url.toLowerCase().includes(cleanQ)) ||
          (item.fileName && item.fileName.toLowerCase().includes(cleanQ)) ||
          (item.tags || []).some((t) => t.toLowerCase().includes(cleanQ))
        ) {
          const tagSuffix = item.tags?.length
            ? ` · ${item.tags.slice(0, 3).map((t) => `#${t}`).join(' ')}`
            : '';
          hits.push({
            id: `item-${item.id}`,
            kind: 'item',
            title: item.title,
            subtitle: `${b.title} · ${item.domain || item.fileName || item.type}${tagSuffix}`,
            boardId: b.id,
            itemType: item.type,
            onExecute: () => {
              onSelectBoard(b.id);
              onClose();
            },
          });
        }
      });
    });

    // Tasks
    activeBoards.forEach((b) => {
      b.tasks.forEach((task) => {
        if (!q || task.text.toLowerCase().includes(q)) {
          hits.push({
            id: `task-${task.id}`,
            kind: 'task',
            title: task.text,
            subtitle: `Task in ${b.title}`,
            boardId: b.id,
            taskId: task.id,
            completed: task.completed,
            onExecute: () => {
              onToggleTask(b.id, task.id);
            },
          });
        }
      });
    });

    if (!q) {
      return [
        {
          id: 'action-save',
          kind: 'action',
          title: 'Universal Quick Save',
          subtitle: 'บันทึกลิงก์ รูปภาพ ไฟล์ โน้ต หรือ Task ทันที',
          onExecute: () => {
            onClose();
            onUniversalSave();
          },
        },
        {
          id: 'action-board',
          kind: 'action',
          title: 'สร้างบอร์ดใหม่ (+ New Board)',
          subtitle: 'สร้างหมวดหมู่ภาพใหม่ลงใน Pinora',
          onExecute: () => {
            onClose();
            onCreateBoard();
          },
        },
        ...hits.slice(0, 8),
      ];
    }

    return hits.slice(0, 12);
  }, [query, activeBoards, onSelectBoard, onToggleTask, onClose, onCreateBoard, onUniversalSave]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) => (results.length ? (prev + 1) % results.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) =>
          results.length ? (prev - 1 + results.length) % results.length : 0
        );
      } else if (e.key === 'Enter' && results[selectedIndex]) {
        e.preventDefault();
        results[selectedIndex].onExecute();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, results, selectedIndex, onClose]);

  if (!open) return null;

  const renderHitIcon = (hit: SearchHit) => {
    if (hit.kind === 'action') {
      return hit.id === 'action-board' ? (
        <FolderPlus className="w-4 h-4 text-violet-600" />
      ) : (
        <Plus className="w-4 h-4 text-violet-600" />
      );
    }
    if (hit.kind === 'board') {
      const board = activeBoards.find((b) => b.id === hit.boardId);
      return board ? <BoardIcon icon={board.icon} className="w-4 h-4" /> : null;
    }
    if (hit.kind === 'task') {
      return (
        <CheckSquare
          className={`w-4 h-4 ${hit.completed ? 'text-emerald-500' : 'text-violet-500'}`}
        />
      );
    }
    switch (hit.itemType) {
      case 'image':
        return <ImageIcon className="w-4 h-4 text-pink-500" />;
      case 'video':
        return <Video className="w-4 h-4 text-indigo-500" />;
      case 'file':
        return <FileText className="w-4 h-4 text-violet-600" />;
      case 'note':
        return <StickyNote className="w-4 h-4 text-amber-500" />;
      case 'link':
      default:
        return <Link2 className="w-4 h-4 text-sky-500" />;
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[10vh] p-4 bg-slate-900/40 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Global Command Search"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl rounded-[24px] bg-white/96 backdrop-blur-2xl border border-white shadow-[0_32px_80px_-20px_rgba(30,27,46,0.42)] overflow-hidden"
      >
        <div className="flex items-center gap-3 px-5 py-4 border-b border-violet-100">
          <Search className="w-5 h-5 text-violet-600 shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ค้นหาบอร์ด ลิงก์ รูปภาพ ไฟล์ โน้ต หรือ Checklist..."
            autoFocus
            className="flex-1 bg-transparent text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="p-1 rounded-lg text-slate-400 hover:bg-slate-100"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <span className="px-2 py-0.5 rounded-md bg-slate-100 text-[11px] font-mono text-slate-500">
            ESC
          </span>
        </div>

        <div className="max-h-[58vh] overflow-y-auto p-2">
          {results.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-sm font-semibold text-slate-700">ไม่พบข้อมูลที่ตรงกับ "{query}"</p>
              <p className="text-xs text-slate-400 mt-1">
                ลองค้นด้วยชื่อบอร์ด ชื่อไฟล์ โดเมนลิงก์ หรือคำในโน้ต
              </p>
            </div>
          ) : (
            results.map((hit, idx) => (
              <button
                key={hit.id}
                type="button"
                onMouseEnter={() => setSelectedIndex(idx)}
                onClick={hit.onExecute}
                className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-left transition-colors ${
                  idx === selectedIndex ? 'bg-[#EDE9FE]/85 text-violet-900' : 'hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 rounded-xl bg-white shadow-2xs border border-violet-100/80 flex items-center justify-center shrink-0">
                    {renderHitIcon(hit)}
                  </div>
                  <div className="min-w-0">
                    <div
                      className={`text-sm font-semibold truncate ${
                        hit.completed ? 'line-through text-slate-400' : 'text-slate-800'
                      }`}
                    >
                      {hit.title}
                    </div>
                    <div className="text-xs text-slate-500 truncate">{hit.subtitle}</div>
                  </div>
                </div>
                {idx === selectedIndex && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-violet-700 shrink-0">
                    {hit.kind === 'task' ? 'Toggle' : 'Open'}
                    <CornerDownLeft className="w-3 h-3" />
                  </span>
                )}
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
