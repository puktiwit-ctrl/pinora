import React, { useEffect, useRef, useState } from 'react';
import {
  Bell,
  CheckCheck,
  ChevronDown,
  Cloud,
  Download,
  HardDrive,
  LogIn,
  LogOut,
  Menu,
  RotateCcw,
  Search,
  Upload,
  X,
} from 'lucide-react';
import { ActivityNotification } from '../types/pinora';

interface TopBarProps {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onOpenCommandPalette: () => void;
  onOpenMobileSidebar: () => void;
  notifications: ActivityNotification[];
  onMarkAllNotificationsRead: () => void;
  onClickNotification: (notif: ActivityNotification) => void;
  user: {
    name: string;
    handle: string;
    plan: 'Free' | 'Pro';
    avatar: string;
  };
  isCloudSignedIn: boolean;
  cloudSyncing: boolean;
  onSignInGoogle: () => void;
  onSignOutGoogle: () => void;
  onExportBackup: () => void;
  onImportBackup: (file: File) => void;
  onResetDemo: () => void;
  onOpenStorageModal: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  searchQuery,
  onSearchChange,
  onOpenCommandPalette,
  onOpenMobileSidebar,
  notifications,
  onMarkAllNotificationsRead,
  onClickNotification,
  user,
  isCloudSignedIn,
  cloudSyncing,
  onSignInGoogle,
  onSignOutGoogle,
  onExportBackup,
  onImportBackup,
  onResetDemo,
  onOpenStorageModal,
}) => {
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const unreadCount = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <header className="sticky top-0 z-30 px-4 sm:px-6 lg:px-8 py-3.5 bg-[#f7f5fc]/80 backdrop-blur-xl">
      <div className="flex items-center justify-between gap-4">
        {/* Left: Mobile Menu + Global Search */}
        <div className="flex items-center gap-3 flex-1 max-w-[540px]">
          <button
            type="button"
            onClick={onOpenMobileSidebar}
            className="lg:hidden p-2.5 rounded-xl bg-white/90 border border-violet-100 text-slate-600 hover:text-violet-700 shadow-xs shrink-0"
            aria-label="Open menu"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div className="relative flex-1">
            <Search className="w-[18px] h-[18px] text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search anything or #tag... (Ctrl + K)"
              aria-label="Search boards, links, notes, tags, and tasks"
              className="w-full pl-11 pr-24 py-2.5 rounded-full bg-white/92 border border-white shadow-[0_6px_22px_-10px_rgba(124,58,237,0.18)] text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-400/70 focus:border-violet-200 transition-all"
            />
            <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1">
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  className="p-1 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
                  aria-label="Clear search"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={onOpenCommandPalette}
                title="Open Quick Search (Ctrl + K)"
                className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-mono font-medium text-slate-400 hover:text-violet-700 hover:bg-violet-50 transition-colors whitespace-nowrap"
              >
                Ctrl + K
              </button>
            </div>
          </div>
        </div>

        {/* Right: Cloud Sync Auth + Notifications + Profile */}
        <div className="flex items-center gap-2.5 shrink-0">
          {!isCloudSignedIn ? (
            <button
              type="button"
              onClick={onSignInGoogle}
              disabled={cloudSyncing}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-white/92 border border-violet-200/80 shadow-[0_4px_14px_-6px_rgba(124,58,237,0.22)] text-xs font-semibold text-violet-700 hover:bg-violet-50 transition-all whitespace-nowrap disabled:opacity-60"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">เข้าสู่ระบบ Cloud Sync</span>
              <span className="sm:hidden">Sign in</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenStorageModal}
              title="ซิงก์ข้อมูลข้ามอุปกรณ์ด้วย Firebase Cloud"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50/90 border border-emerald-200/70 text-[11.5px] font-semibold text-emerald-700 hover:bg-emerald-100/80 transition-colors whitespace-nowrap"
            >
              <Cloud className="w-3.5 h-3.5" />
              <span>{cloudSyncing ? 'กำลังซิงก์...' : 'Cloud Synced'}</span>
            </button>
          )}

          {/* Notification Bell */}
          <div className="relative" ref={notifRef}>
            <button
              type="button"
              onClick={() => {
                setNotifOpen((prev) => !prev);
                setProfileOpen(false);
              }}
              aria-label="Notifications"
              className="relative w-10 h-10 rounded-full bg-white/90 border border-white shadow-[0_4px_14px_-6px_rgba(124,58,237,0.2)] flex items-center justify-center text-slate-600 hover:text-violet-700 hover:bg-white transition-colors"
            >
              <Bell className="w-[18px] h-[18px]" />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center tabular-nums shadow-xs">
                  {unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2.5 w-80 sm:w-96 rounded-2xl bg-white/96 backdrop-blur-xl border border-violet-100 shadow-[0_20px_50px_-15px_rgba(30,27,46,0.22)] p-3 z-50">
                <div className="flex items-center justify-between px-2 py-1.5 mb-1">
                  <span className="text-sm font-bold text-slate-800">การแจ้งเตือนล่าสุด</span>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={onMarkAllNotificationsRead}
                      className="text-xs font-medium text-violet-600 hover:text-violet-800 inline-flex items-center gap-1 whitespace-nowrap"
                    >
                      <CheckCheck className="w-3.5 h-3.5" />
                      อ่านทั้งหมด
                    </button>
                  )}
                </div>
                <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                  {notifications.length === 0 ? (
                    <div className="py-8 text-center text-xs text-slate-400">
                      ยังไม่มีการแจ้งเตือนใหม่
                    </div>
                  ) : (
                    notifications.map((notif) => (
                      <button
                        key={notif.id}
                        type="button"
                        onClick={() => {
                          onClickNotification(notif);
                          setNotifOpen(false);
                        }}
                        className={`w-full text-left px-2.5 py-2.5 rounded-xl hover:bg-violet-50/70 transition-colors ${
                          notif.read ? 'opacity-70' : 'bg-violet-50/35'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-[13px] font-semibold text-slate-800 leading-snug">
                            {notif.title}
                          </span>
                          <span className="text-[11px] text-slate-400 whitespace-nowrap shrink-0">
                            {notif.timeLabel}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">
                          {notif.detail}
                        </p>
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Profile Avatar Menu */}
          <div className="relative" ref={profileRef}>
            <button
              type="button"
              onClick={() => {
                setProfileOpen((prev) => !prev);
                setNotifOpen(false);
              }}
              aria-label="Workspace profile menu"
              className="flex items-center gap-1.5 pl-1 pr-2 py-1 rounded-full bg-white/90 border border-white shadow-[0_4px_14px_-6px_rgba(124,58,237,0.2)] hover:bg-white transition-colors"
            >
              <img
                src={user.avatar}
                alt={user.name}
                referrerPolicy="no-referrer"
                className="w-8 h-8 rounded-full object-cover ring-2 ring-violet-100"
              />
              <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
            </button>

            {profileOpen && (
              <div className="absolute right-0 mt-2.5 w-64 rounded-2xl bg-white/96 backdrop-blur-xl border border-violet-100 shadow-[0_20px_50px_-15px_rgba(30,27,46,0.22)] p-2 z-50">
                <div className="px-3 py-2.5 border-b border-slate-100 mb-1">
                  <div className="text-sm font-bold text-slate-800 truncate">{user.name}</div>
                  <div className="text-xs text-slate-500 truncate">
                    {isCloudSignedIn ? `${user.handle} · Cloud` : `@${user.handle} · Local`} · {user.plan}
                  </div>
                </div>

                {!isCloudSignedIn ? (
                  <button
                    type="button"
                    onClick={() => {
                      onSignInGoogle();
                      setProfileOpen(false);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-violet-700 hover:bg-violet-50 transition-colors"
                  >
                    <LogIn className="w-4 h-4 text-violet-600" />
                    เข้าสู่ระบบด้วย Google (Cloud Sync)
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      onSignOutGoogle();
                      setProfileOpen(false);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-700 hover:bg-violet-50 hover:text-violet-700 transition-colors"
                  >
                    <LogOut className="w-4 h-4 text-slate-500" />
                    ออกจากระบบ (กลับโหมด Local)
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    onOpenStorageModal();
                    setProfileOpen(false);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-700 hover:bg-violet-50 hover:text-violet-700 transition-colors"
                >
                  <HardDrive className="w-4 h-4 text-violet-500" />
                  จัดการพื้นที่จัดเก็บ & Pro
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onExportBackup();
                    setProfileOpen(false);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-700 hover:bg-violet-50 hover:text-violet-700 transition-colors"
                >
                  <Download className="w-4 h-4 text-slate-500" />
                  Export Backup (JSON)
                </button>

                {!isCloudSignedIn && (
                  <>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-700 hover:bg-violet-50 hover:text-violet-700 transition-colors"
                    >
                      <Upload className="w-4 h-4 text-slate-500" />
                      Import Backup (JSON)
                    </button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="application/json"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          onImportBackup(file);
                          setProfileOpen(false);
                        }
                        e.target.value = '';
                      }}
                    />

                    <div className="my-1 border-t border-slate-100" />
                    <button
                      type="button"
                      onClick={() => {
                        onResetDemo();
                        setProfileOpen(false);
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-rose-600 hover:bg-rose-50 transition-colors"
                    >
                      <RotateCcw className="w-4 h-4" />
                      รีเซ็ตข้อมูลตัวอย่าง
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
