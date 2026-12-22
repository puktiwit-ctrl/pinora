import React from 'react';
import {
  Archive,
  ArrowRight,
  CheckSquare,
  Crown,
  FileText,
  Hash,
  Home,
  Image as ImageIcon,
  LayoutGrid,
  Link2,
  Plus,
  Sparkles,
  Trash2,
  Users,
  Video,
  X,
} from 'lucide-react';
import { NavSection, QuickFilter } from '../types/pinora';
import { PinoraLogo } from './PinoraLogo';

interface SidebarProps {
  activeNav: NavSection;
  activeFilter: QuickFilter;
  selectedTag: string | null;
  popularTags: Array<{ tag: string; count: number }>;
  onSelectNav: (nav: NavSection) => void;
  onSelectFilter: (filter: QuickFilter) => void;
  onSelectTag: (tag: string | null) => void;
  onNewBoard: () => void;
  onOpenProModal: () => void;
  counts: {
    all: number;
    image: number;
    video: number;
    file: number;
    link: number;
    task: number;
    archivedBoards: number;
    trashedBoards: number;
  };
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeNav,
  activeFilter,
  selectedTag,
  popularTags,
  onSelectNav,
  onSelectFilter,
  onSelectTag,
  onNewBoard,
  onOpenProModal,
  counts,
  mobileOpen,
  onCloseMobile,
}) => {
  const navItems: Array<{
    id: NavSection;
    label: string;
    icon: React.ReactNode;
    badge?: number;
  }> = [
    { id: 'home', label: 'Home', icon: <Home className="w-[18px] h-[18px]" /> },
    { id: 'my-boards', label: 'My Boards', icon: <LayoutGrid className="w-[18px] h-[18px]" /> },
    { id: 'shared', label: 'Shared with me', icon: <Users className="w-[18px] h-[18px]" /> },
    {
      id: 'archive',
      label: 'Archive',
      icon: <Archive className="w-[18px] h-[18px]" />,
      badge: counts.archivedBoards > 0 ? counts.archivedBoards : undefined,
    },
    {
      id: 'trash',
      label: 'Trash',
      icon: <Trash2 className="w-[18px] h-[18px]" />,
      badge: counts.trashedBoards > 0 ? counts.trashedBoards : undefined,
    },
  ];

  const filterItems: Array<{
    id: QuickFilter;
    label: string;
    icon: React.ReactNode;
    count: number;
  }> = [
    {
      id: 'all',
      label: 'All Items',
      icon: <Sparkles className="w-4 h-4" />,
      count: counts.all,
    },
    {
      id: 'image',
      label: 'Images',
      icon: <ImageIcon className="w-4 h-4" />,
      count: counts.image,
    },
    {
      id: 'video',
      label: 'Videos',
      icon: <Video className="w-4 h-4" />,
      count: counts.video,
    },
    {
      id: 'file',
      label: 'Files',
      icon: <FileText className="w-4 h-4" />,
      count: counts.file,
    },
    {
      id: 'link',
      label: 'Links',
      icon: <Link2 className="w-4 h-4" />,
      count: counts.link,
    },
    {
      id: 'task',
      label: 'Tasks',
      icon: <CheckSquare className="w-4 h-4" />,
      count: counts.task,
    },
  ];

  const handleNavClick = (id: NavSection) => {
    onSelectTag(null);
    onSelectNav(id);
    onCloseMobile();
  };

  const handleFilterClick = (id: QuickFilter) => {
    onSelectTag(null);
    onSelectFilter(id);
    onCloseMobile();
  };

  const handleTagClick = (tag: string) => {
    onSelectTag(selectedTag === tag ? null : tag);
    onCloseMobile();
  };

  const content = (
    <div className="flex flex-col h-full px-4 py-5 select-none">
      {/* Brand Header */}
      <div className="flex items-center justify-between px-1 mb-5">
        <button
          type="button"
          onClick={() => {
            onSelectTag(null);
            onSelectNav('home');
            onSelectFilter('all');
            onCloseMobile();
          }}
          className="text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 rounded-xl"
        >
          <PinoraLogo />
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden p-2 rounded-xl text-slate-500 hover:bg-violet-50 hover:text-violet-700 transition-colors"
          aria-label="Close sidebar"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Primary New Board CTA */}
      <button
        type="button"
        onClick={() => {
          onNewBoard();
          onCloseMobile();
        }}
        className="w-full mb-5 flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#7C5DFA] to-[#684AF2] text-white text-sm font-semibold shadow-[0_10px_24px_-8px_rgba(109,93,246,0.65)] hover:brightness-105 active:scale-[0.99] transition-all whitespace-nowrap"
      >
        <Plus className="w-4 h-4 stroke-[2.5]" />
        <span>New Board</span>
      </button>

      {/* Main Navigation */}
      <nav className="space-y-1 mb-5" aria-label="Primary navigation">
        {navItems.map((item) => {
          const isActive = activeNav === item.id && !selectedTag;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavClick(item.id)}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-[14px] transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-[#EDE9FE] text-[#6D28D9] font-semibold'
                  : 'text-slate-600 font-medium hover:bg-violet-50/80 hover:text-slate-900'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <span className={isActive ? 'text-[#7C3AED]' : 'text-slate-500'}>
                  {item.icon}
                </span>
                <span className="truncate">{item.label}</span>
              </span>
              {item.badge !== undefined && (
                <span className="text-xs font-medium tabular-nums text-slate-400">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Quick Filters */}
      <div className="mb-5">
        <div className="px-3 mb-2 text-[13px] font-semibold text-slate-700">
          Quick Filters
        </div>
        <div className="space-y-0.5" role="group" aria-label="Quick Filters">
          {filterItems.map((filter) => {
            const isActive =
              !selectedTag &&
              activeFilter === filter.id &&
              (activeNav === 'home' || activeNav === 'my-boards' || activeNav === 'shared');
            return (
              <button
                key={filter.id}
                type="button"
                onClick={() => handleFilterClick(filter.id)}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-[13.5px] transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-[#EDE9FE]/90 text-[#6D28D9] font-semibold'
                    : 'text-slate-600 font-medium hover:bg-violet-50/70 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <span className={isActive ? 'text-[#7C3AED]' : 'text-slate-400'}>
                    {filter.icon}
                  </span>
                  <span className="truncate">{filter.label}</span>
                </span>
                <span
                  className={`text-xs tabular-nums ${
                    isActive ? 'text-[#6D28D9] font-semibold' : 'text-slate-400 font-medium'
                  }`}
                >
                  {filter.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Popular #Tags */}
      {popularTags.length > 0 && (
        <div className="mb-5 flex-1">
          <div className="px-3 mb-2 flex items-center justify-between">
            <span className="text-[13px] font-semibold text-slate-700">Tags</span>
            {selectedTag && (
              <button
                type="button"
                onClick={() => onSelectTag(null)}
                className="text-[11px] font-semibold text-violet-600 hover:underline"
              >
                ล้าง
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-1.5 px-2" role="group" aria-label="Filter by tag">
            {popularTags.slice(0, 8).map(({ tag, count }) => {
              const active = selectedTag === tag;
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => handleTagClick(tag)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11.5px] font-semibold transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#7C3AED] text-white shadow-xs'
                      : 'bg-violet-50/90 text-violet-700 hover:bg-violet-100'
                  }`}
                >
                  <Hash className="w-3 h-3 opacity-80" />
                  <span>{tag}</span>
                  <span className={`text-[10px] tabular-nums ${active ? 'text-white/80' : 'text-violet-400'}`}>
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Upgrade / Storage Card */}
      <div className="rounded-2xl p-4 bg-gradient-to-br from-[#F4F0FF] via-[#EFEAFF] to-[#E9E2FF] border border-white/80 shadow-[0_8px_22px_-12px_rgba(124,58,237,0.28)] mt-auto">
        <div className="flex items-center gap-2 mb-1">
          <Crown className="w-4 h-4 text-amber-500 fill-amber-400 shrink-0" />
          <span className="text-[13.5px] font-bold text-slate-800 whitespace-nowrap">
            Upgrade to Pro
          </span>
        </div>
        <p className="text-[11.5px] text-slate-500 mb-3 leading-snug">
          More storage, more power.
        </p>
        <button
          type="button"
          onClick={() => {
            onOpenProModal();
            onCloseMobile();
          }}
          className="w-full py-2 px-3 rounded-full bg-gradient-to-r from-[#7C5DFA] to-[#684AF2] text-white text-xs font-semibold flex items-center justify-center gap-1.5 shadow-sm hover:brightness-105 transition-all whitespace-nowrap"
        >
          <span>Go Pro</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-[240px] shrink-0 glass-sidebar sticky top-0 h-screen overflow-y-auto z-20">
        {content}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/35 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative w-[264px] max-w-[82vw] h-full bg-white/95 backdrop-blur-xl shadow-2xl overflow-y-auto z-10">
            {content}
          </aside>
        </div>
      )}
    </>
  );
};
