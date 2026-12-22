/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { Archive, FolderOpen, Plus, Trash2 } from 'lucide-react';
import { AddNewCardTile, DroppedPayload } from './components/AddNewCardTile';
import { BoardCard } from './components/BoardCard';
import { BoardDetailModal } from './components/BoardDetailModal';
import { CommandSearchModal } from './components/CommandSearchModal';
import { FilteredItemsView } from './components/FilteredItemsView';
import { HeroBanner } from './components/HeroBanner';
import { MediaLightboxModal } from './components/MediaLightboxModal';
import { NewBoardModal } from './components/NewBoardModal';
import { ProStorageModal } from './components/ProStorageModal';
import { SharedBoardView } from './components/SharedBoardView';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { UniversalSaveModal } from './components/UniversalSaveModal';
import { PINORA_ASSETS } from './data/seedData';
import { auth, signInWithGoogle, signOutFromPinora } from './firebase';
import {
  createCloudBoard,
  createCloudItem,
  createCloudTask,
  deleteCloudBoard,
  deleteCloudItem,
  deleteCloudTask,
  ensureUserProfileAndInitialSync,
  fetchPublicSharedBoard,
  moveCloudItem,
  normalizeTags,
  subscribeUserBoards,
  toggleCloudBoardFlag,
  toggleCloudTask,
  updateCloudBoardMeta,
  updateCloudBoardShare,
  updateCloudBoardSortOrders,
  updateCloudBoardStatus,
  updateCloudItem,
  updateCloudUserPlan,
} from './services/cloudSync';
import { pinoraRepository } from './services/repository';
import {
  ActivityNotification,
  Board,
  BoardIconKey,
  BoardLayout,
  NavSection,
  PinoraWorkspaceState,
  QuickFilter,
  SavedItem,
} from './types/pinora';

type MyBoardsSubFilter = 'all' | 'pinned' | 'starred';

function makeId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export default function App() {
  // Check if opened via public shared board link (?share=<boardId>)
  const [shareBoardId, setShareBoardId] = useState<string | null>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('share');
  });
  const [sharedBoardData, setSharedBoardData] = useState<Board | null>(null);
  const [sharedBoardLoading, setSharedBoardLoading] = useState(false);
  const [sharedBoardError, setSharedBoardError] = useState<string | null>(null);

  // Local workspace state (also used as optimistic view when cloud-synced)
  const [workspace, setWorkspace] = useState<PinoraWorkspaceState>(() =>
    pinoraRepository.loadWorkspace()
  );

  // Firebase Auth & Cloud Sync state
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [cloudSyncing, setCloudSyncing] = useState(false);
  const [cloudError, setCloudError] = useState<Error | null>(null);

  // Navigation & Filtering
  const [activeNav, setActiveNav] = useState<NavSection>('home');
  const [activeFilter, setActiveFilter] = useState<QuickFilter>('all');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [myBoardsSubFilter, setMyBoardsSubFilter] = useState<MyBoardsSubFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [draggedBoardId, setDraggedBoardId] = useState<string | null>(null);

  // Modals & Lightbox
  const [openBoardId, setOpenBoardId] = useState<string | null>(null);
  const [newBoardOpen, setNewBoardOpen] = useState(false);
  const [commandSearchOpen, setCommandSearchOpen] = useState(false);
  const [proModalOpen, setProModalOpen] = useState(false);
  const [universalSaveState, setUniversalSaveState] = useState<{
    open: boolean;
    boardId?: string;
    payload?: DroppedPayload | null;
  }>({ open: false });
  const [lightboxState, setLightboxState] = useState<{
    item: SavedItem | null;
    siblings: SavedItem[];
    boardTitle: string;
  }>({ item: null, siblings: [], boardTitle: '' });

  // Subtle toast notification
  const [toast, setToast] = useState<string | null>(null);

  if (cloudError) {
    throw cloudError;
  }

  const showToast = (message: string) => {
    setToast(message);
  };

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // Load shared public board when ?share=<boardId> is present
  useEffect(() => {
    if (!shareBoardId) return;
    let active = true;
    setSharedBoardLoading(true);
    setSharedBoardError(null);

    fetchPublicSharedBoard(shareBoardId)
      .then((board) => {
        if (!active) return;
        setSharedBoardData(board);
        if (!board) {
          setSharedBoardError('ไม่พบบอร์ดที่แชร์ หรือบอร์ดไม่ได้เปิดแชร์สาธารณะ');
        }
      })
      .catch(() => {
        if (!active) return;
        setSharedBoardError('ไม่สามารถเข้าถึงบอร์ดนี้ได้ (อาจถูกตั้งค่าเป็นส่วนตัว)');
      })
      .finally(() => {
        if (active) setSharedBoardLoading(false);
      });

    return () => {
      active = false;
    };
  }, [shareBoardId]);

  // Subscribe to Firebase Auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  // Connect live Firestore sync whenever authenticated
  useEffect(() => {
    if (!authReady) return;

    if (!firebaseUser) {
      // Reload local workspace when signed out
      setWorkspace(pinoraRepository.loadWorkspace());
      setCloudSyncing(false);
      return;
    }

    let cancelled = false;
    let unsubscribeBoards: (() => void) | null = null;
    const uid = firebaseUser.uid;
    const displayName = firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Pinora User';
    const emailHandle = firebaseUser.email || 'pinora.cloud';
    const avatarUrl = firebaseUser.photoURL || PINORA_ASSETS.personalAnime;

    setCloudSyncing(true);

    const startCloudSession = async () => {
      try {
        const localSeed = pinoraRepository.loadWorkspace();
        const profile = await ensureUserProfileAndInitialSync(uid, displayName, localSeed.boards);
        if (cancelled) return;

        setWorkspace((prev) => ({
          ...prev,
          storageLimitGB: profile.storageLimitGB,
          user: {
            name: displayName,
            handle: emailHandle,
            plan: profile.plan,
            avatar: avatarUrl,
          },
        }));

        unsubscribeBoards = subscribeUserBoards(
          uid,
          (cloudBoards) => {
            if (cancelled) return;
            setWorkspace((prev) => ({
              ...prev,
              boards: cloudBoards,
              user: {
                ...prev.user,
                name: displayName,
                handle: emailHandle,
                avatar: avatarUrl,
              },
            }));
            setCloudSyncing(false);
          },
          (err) => {
            if (!cancelled) {
              setCloudSyncing(false);
              setCloudError(err);
            }
          }
        );
      } catch (err) {
        if (!cancelled) {
          setCloudSyncing(false);
          setCloudError(err instanceof Error ? err : new Error(String(err)));
        }
      }
    };

    void startCloudSession();

    return () => {
      cancelled = true;
      if (unsubscribeBoards) unsubscribeBoards();
    };
  }, [authReady, firebaseUser]);

  // Persist to LocalStorage only when in Local Mode
  useEffect(() => {
    if (!firebaseUser) {
      pinoraRepository.saveWorkspace(workspace);
    }
  }, [workspace, firebaseUser]);

  // Global keyboard shortcut: Ctrl+K / Cmd+K
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Global Universal Paste (Ctrl+V when not focused in an input or modal)
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditable =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (
        isEditable ||
        shareBoardId ||
        newBoardOpen ||
        commandSearchOpen ||
        universalSaveState.open ||
        proModalOpen ||
        openBoardId ||
        lightboxState.item
      ) {
        return;
      }

      const items = e.clipboardData?.items;
      if (items) {
        for (let i = 0; i < items.length; i++) {
          if (items[i].type.startsWith('image/')) {
            const file = items[i].getAsFile();
            if (file) {
              const reader = new FileReader();
              reader.onload = () => {
                setUniversalSaveState({
                  open: true,
                  payload: {
                    type: 'image',
                    title: 'Pasted Image',
                    imageUrl: typeof reader.result === 'string' ? reader.result : undefined,
                    fileName: file.name || 'clipboard-image.png',
                    fileSizeMB: Number(Math.max(0.2, file.size / (1024 * 1024)).toFixed(1)),
                  },
                });
              };
              reader.readAsDataURL(file);
              return;
            }
          }
        }
      }

      const text = e.clipboardData?.getData('text/plain')?.trim();
      if (text) {
        const isUrl = /^https?:\/\//i.test(text);
        setUniversalSaveState({
          open: true,
          payload: isUrl
            ? {
                type: 'link',
                url: text,
                title: text.replace(/^https?:\/\/(www\.)?/i, '').split('/')[0],
              }
            : {
                type: 'note',
                title: text.slice(0, 48),
                content: text,
              },
        });
      }
    };

    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [
    shareBoardId,
    newBoardOpen,
    commandSearchOpen,
    universalSaveState.open,
    proModalOpen,
    openBoardId,
    lightboxState.item,
  ]);

  // Derived metrics
  const activeBoards = useMemo(
    () => workspace.boards.filter((b) => b.status === 'active'),
    [workspace.boards]
  );

  const sidebarCounts = useMemo(() => {
    const items = activeBoards.flatMap((b) => b.items);
    const tasks = activeBoards.flatMap((b) => b.tasks);
    return {
      all: items.length + tasks.length,
      image: items.filter((i) => i.type === 'image').length,
      video: items.filter((i) => i.type === 'video').length,
      file: items.filter((i) => i.type === 'file').length,
      link: items.filter((i) => i.type === 'link').length,
      task: tasks.length,
      archivedBoards: workspace.boards.filter((b) => b.status === 'archived').length,
      trashedBoards: workspace.boards.filter((b) => b.status === 'trashed').length,
    };
  }, [activeBoards, workspace.boards]);

  const popularTags = useMemo(() => {
    const map = new Map<string, number>();
    activeBoards.forEach((b) => {
      b.items.forEach((item) => {
        (item.tags || []).forEach((rawTag) => {
          const t = rawTag.toLowerCase();
          map.set(t, (map.get(t) || 0) + 1);
        });
      });
    });
    return Array.from(map.entries())
      .map(([tag, count]) => ({ tag, count }))
      .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
  }, [activeBoards]);

  const heroMetrics = useMemo(() => {
    const usedStorageMB = workspace.boards
      .filter((b) => b.status !== 'trashed')
      .flatMap((b) => b.items)
      .reduce((acc, item) => acc + (item.fileSizeMB ?? 0.01), 0);

    const limitMB = workspace.storageLimitGB * 1024;
    const storagePercent = limitMB > 0 ? (usedStorageMB / limitMB) * 100 : 0;
    const allActiveTasks = activeBoards.flatMap((b) => b.tasks);
    const completedInActive = allActiveTasks.filter((t) => t.completed).length;

    return {
      boardCount: activeBoards.length,
      usedStorageMB,
      storagePercent,
      completedTasks: completedInActive,
      totalTasks: allActiveTasks.length,
    };
  }, [workspace, activeBoards]);

  // Filtered boards for the main workspace grid
  const displayedBoards = useMemo(() => {
    const q = searchQuery.trim().toLowerCase().replace(/^#+/, '');

    let list = workspace.boards.filter((b) => {
      if (activeNav === 'archive') return b.status === 'archived';
      if (activeNav === 'trash') return b.status === 'trashed';
      if (activeNav === 'shared') return b.status === 'active' && Boolean(b.shared || b.isPublic);
      if (activeNav === 'my-boards') {
        if (b.status !== 'active') return false;
        if (myBoardsSubFilter === 'pinned') return Boolean(b.pinned);
        if (myBoardsSubFilter === 'starred') return Boolean(b.starred);
        return true;
      }
      return b.status === 'active';
    });

    if (q) {
      list = list.filter(
        (b) =>
          b.title.toLowerCase().includes(q) ||
          (b.description && b.description.toLowerCase().includes(q)) ||
          b.tasks.some((t) => t.text.toLowerCase().includes(q)) ||
          b.items.some(
            (i) =>
              i.title.toLowerCase().includes(q) ||
              (i.subtitle && i.subtitle.toLowerCase().includes(q)) ||
              (i.content && i.content.toLowerCase().includes(q)) ||
              (i.url && i.url.toLowerCase().includes(q)) ||
              (i.fileName && i.fileName.toLowerCase().includes(q)) ||
              (i.tags || []).some((t) => t.toLowerCase().includes(q))
          )
      );
    }

    if (activeNav === 'home' || activeNav === 'my-boards') {
      return [...list].sort((a, b) => {
        const pinDiff = Number(Boolean(b.pinned)) - Number(Boolean(a.pinned));
        if (pinDiff !== 0) return pinDiff;
        return (a.sortOrder ?? 0) - (b.sortOrder ?? 0);
      });
    }
    return list;
  }, [workspace.boards, activeNav, myBoardsSubFilter, searchQuery]);

  const openBoard = useMemo(
    () => workspace.boards.find((b) => b.id === openBoardId) || null,
    [workspace.boards, openBoardId]
  );

  // Helper for cloud mutation error handling
  const runCloudOp = (promise: Promise<unknown>) => {
    promise.catch((err) => {
      const message = err instanceof Error ? err.message : String(err);
      if (message.includes('Quota exceeded')) {
        showToast('โควตา Firestore รายวันเต็มแล้ว กรุณาลองใหม่พรุ่งนี้');
      } else {
        setCloudError(err instanceof Error ? err : new Error(message));
      }
    });
  };

  const addNotification = (
    prev: PinoraWorkspaceState,
    title: string,
    detail: string,
    boardId?: string
  ): ActivityNotification[] => [
    {
      id: makeId('notif'),
      title,
      detail,
      timeLabel: 'เมื่อสักครู่',
      read: false,
      boardId,
    },
    ...prev.notifications.slice(0, 14),
  ];

  // Auth Actions
  const handleSignInGoogle = async () => {
    try {
      setCloudSyncing(true);
      await signInWithGoogle();
      showToast('เข้าสู่ระบบสำเร็จ กำลังซิงก์ข้อมูลบน Firebase Cloud');
    } catch {
      setCloudSyncing(false);
      showToast('ยกเลิกการเข้าสู่ระบบ หรือป๊อปอัปถูกบล็อก');
    }
  };

  const handleSignOutGoogle = async () => {
    await signOutFromPinora();
    setOpenBoardId(null);
    showToast('ออกจากระบบแล้ว กลับสู่โหมด LocalStorage');
  };

  // Board & Item Mutations
  const handleToggleTask = (boardId: string, taskId: string) => {
    let nextCompleted = false;
    setWorkspace((prev) => ({
      ...prev,
      boards: prev.boards.map((board) => {
        if (board.id !== boardId) return board;
        return {
          ...board,
          updatedLabel: 'Updated just now',
          updatedAt: new Date().toISOString(),
          tasks: board.tasks.map((t) => {
            if (t.id !== taskId) return t;
            nextCompleted = !t.completed;
            return { ...t, completed: nextCompleted };
          }),
        };
      }),
    }));

    if (firebaseUser) {
      runCloudOp(toggleCloudTask(boardId, taskId, nextCompleted));
    }
  };

  const handleAddTask = (boardId: string, text: string) => {
    const now = new Date().toISOString();
    const taskId = makeId('task');
    setWorkspace((prev) => {
      const targetBoard = prev.boards.find((b) => b.id === boardId);
      return {
        ...prev,
        boards: prev.boards.map((b) =>
          b.id === boardId
            ? {
                ...b,
                updatedLabel: 'Updated just now',
                updatedAt: now,
                tasks: [...b.tasks, { id: taskId, text, completed: false, createdAt: now }],
              }
            : b
        ),
        notifications: addNotification(
          prev,
          'เพิ่มงาน Checklist ใหม่',
          `"${text}" ในบอร์ด ${targetBoard?.title || ''}`,
          boardId
        ),
      };
    });

    if (firebaseUser) {
      runCloudOp(createCloudTask(firebaseUser.uid, boardId, taskId, text));
    }
    showToast('เพิ่มงานลง Checklist เรียบร้อยแล้ว');
  };

  const handleDeleteTask = (boardId: string, taskId: string) => {
    setWorkspace((prev) => ({
      ...prev,
      boards: prev.boards.map((b) =>
        b.id === boardId
          ? {
              ...b,
              updatedLabel: 'Updated just now',
              tasks: b.tasks.filter((t) => t.id !== taskId),
            }
          : b
      ),
    }));

    if (firebaseUser) {
      runCloudOp(deleteCloudTask(boardId, taskId));
    }
  };

  const handleSaveItem = (
    boardId: string,
    itemData: Omit<SavedItem, 'id' | 'boardId' | 'createdAt'>
  ) => {
    const now = new Date().toISOString();
    const itemId = makeId('item');
    const cleanTags = normalizeTags(itemData.tags);
    const newItem: SavedItem = {
      ...itemData,
      tags: cleanTags,
      id: itemId,
      boardId,
      createdAt: now,
    };

    setWorkspace((prev) => {
      const targetBoard = prev.boards.find((b) => b.id === boardId);
      return {
        ...prev,
        boards: prev.boards.map((b) =>
          b.id === boardId
            ? {
                ...b,
                updatedLabel: 'Updated just now',
                updatedAt: now,
                items: [newItem, ...b.items],
              }
            : b
        ),
        notifications: addNotification(
          prev,
          `บันทึก ${itemData.title}`,
          `เพิ่มลงในบอร์ด ${targetBoard?.title || 'Pinora'}`,
          boardId
        ),
      };
    });

    if (firebaseUser) {
      runCloudOp(createCloudItem(firebaseUser.uid, boardId, itemId, { ...itemData, tags: cleanTags }));
    }
    showToast(`บันทึก "${itemData.title}" สำเร็จ`);
  };

  const handleUpdateItem = (
    boardId: string,
    itemId: string,
    updates: { title?: string; subtitle?: string; content?: string; tags?: string[] }
  ) => {
    const cleanTags = updates.tags !== undefined ? normalizeTags(updates.tags) : undefined;
    setWorkspace((prev) => ({
      ...prev,
      boards: prev.boards.map((b) =>
        b.id === boardId
          ? {
              ...b,
              updatedLabel: 'Updated just now',
              items: b.items.map((i) =>
                i.id === itemId
                  ? {
                      ...i,
                      ...(updates.title !== undefined ? { title: updates.title } : {}),
                      ...(updates.subtitle !== undefined ? { subtitle: updates.subtitle } : {}),
                      ...(updates.content !== undefined ? { content: updates.content } : {}),
                      ...(cleanTags !== undefined ? { tags: cleanTags } : {}),
                    }
                  : i
              ),
            }
          : b
      ),
    }));

    // Keep open lightbox in sync immediately
    setLightboxState((prev) =>
      prev.item && prev.item.id === itemId
        ? {
            ...prev,
            item: {
              ...prev.item,
              ...(updates.title !== undefined ? { title: updates.title } : {}),
              ...(updates.subtitle !== undefined ? { subtitle: updates.subtitle } : {}),
              ...(updates.content !== undefined ? { content: updates.content } : {}),
              ...(cleanTags !== undefined ? { tags: cleanTags } : {}),
            },
          }
        : prev
    );

    if (firebaseUser) {
      runCloudOp(updateCloudItem(boardId, itemId, { ...updates, tags: cleanTags }));
    }
    showToast('บันทึกการแก้ไขเรียบร้อยแล้ว');
  };

  const handleDeleteItem = (boardId: string, itemId: string) => {
    setWorkspace((prev) => ({
      ...prev,
      boards: prev.boards.map((b) =>
        b.id === boardId
          ? {
              ...b,
              updatedLabel: 'Updated just now',
              items: b.items.filter((i) => i.id !== itemId),
            }
          : b
      ),
    }));

    if (firebaseUser) {
      runCloudOp(deleteCloudItem(boardId, itemId));
    }
    showToast('ลบไอเทมออกจากบอร์ดแล้ว');
  };

  const handleMoveItem = (fromBoardId: string, toBoardId: string, item: SavedItem) => {
    if (fromBoardId === toBoardId) return;
    const movedItem: SavedItem = { ...item, boardId: toBoardId };
    const destBoard = workspace.boards.find((b) => b.id === toBoardId);

    setWorkspace((prev) => ({
      ...prev,
      boards: prev.boards.map((b) => {
        if (b.id === fromBoardId) {
          return {
            ...b,
            updatedLabel: 'Updated just now',
            items: b.items.filter((i) => i.id !== item.id),
          };
        }
        if (b.id === toBoardId) {
          return {
            ...b,
            updatedLabel: 'Updated just now',
            items: [movedItem, ...b.items],
          };
        }
        return b;
      }),
    }));

    if (firebaseUser) {
      runCloudOp(moveCloudItem(firebaseUser.uid, fromBoardId, toBoardId, item));
    }
    showToast(`ย้าย "${item.title}" ไปยังบอร์ด ${destBoard?.title || ''} แล้ว`);
  };

  const handleCreateBoard = (payload: {
    title: string;
    description: string;
    icon: BoardIconKey;
    layout: BoardLayout;
    coverImage?: string;
    initialTasks: string[];
  }) => {
    const now = new Date().toISOString();
    const newId = makeId('board');
    const minOrder = workspace.boards.reduce(
      (min, b) => Math.min(min, b.sortOrder ?? 0),
      0
    );
    const sortOrder = minOrder - 1;

    const newBoard: Board = {
      id: newId,
      ownerId: firebaseUser?.uid,
      title: payload.title,
      description: payload.description,
      icon: payload.icon,
      layout: payload.layout,
      status: 'active',
      isPublic: false,
      shared: false,
      pinned: false,
      starred: false,
      sortOrder,
      coverImage: payload.coverImage,
      coverHeadline: payload.layout === 'featured' ? payload.title : undefined,
      coverSubtitle:
        payload.layout === 'featured' ? payload.description || 'New Collection' : undefined,
      featuredTitle: payload.layout === 'video' ? payload.title : undefined,
      videoDuration: payload.layout === 'video' ? '08:45' : undefined,
      updatedLabel: 'Updated just now',
      updatedAt: now,
      createdAt: now,
      tasks: payload.initialTasks.map((text) => ({
        id: makeId('task'),
        text,
        completed: false,
        createdAt: now,
      })),
      items: payload.coverImage
        ? [
            {
              id: makeId('item'),
              boardId: newId,
              type: 'image',
              title: `${payload.title} Cover`,
              imageUrl: payload.coverImage,
              fileSizeMB: 2.4,
              tags: [],
              createdAt: now,
            },
          ]
        : [],
    };

    setWorkspace((prev) => ({
      ...prev,
      boards: [newBoard, ...prev.boards],
      notifications: addNotification(
        prev,
        `สร้างบอร์ด "${payload.title}"`,
        'พร้อมเก็บลิงก์ รูปภาพ และ Checklist แล้ว',
        newId
      ),
    }));

    if (firebaseUser) {
      runCloudOp(createCloudBoard(firebaseUser.uid, newBoard, sortOrder));
    }

    setActiveNav('home');
    setActiveFilter('all');
    setSelectedTag(null);
    showToast(`สร้างบอร์ด "${payload.title}" เรียบร้อยแล้ว`);
  };

  const handleRenameBoard = (boardId: string, title: string, description: string) => {
    setWorkspace((prev) => ({
      ...prev,
      boards: prev.boards.map((b) =>
        b.id === boardId ? { ...b, title, description, updatedLabel: 'Updated just now' } : b
      ),
    }));
    if (firebaseUser) {
      runCloudOp(updateCloudBoardMeta(boardId, title, description));
    }
    showToast('อัปเดตข้อมูลบอร์ดแล้ว');
  };

  const handleTogglePin = (boardId: string) => {
    const current = workspace.boards.find((b) => b.id === boardId);
    const nextPinned = !current?.pinned;
    setWorkspace((prev) => ({
      ...prev,
      boards: prev.boards.map((b) => (b.id === boardId ? { ...b, pinned: nextPinned } : b)),
    }));
    if (firebaseUser) {
      runCloudOp(toggleCloudBoardFlag(boardId, 'pinned', nextPinned));
    }
  };

  const handleToggleStar = (boardId: string) => {
    const current = workspace.boards.find((b) => b.id === boardId);
    const nextStarred = !current?.starred;
    setWorkspace((prev) => ({
      ...prev,
      boards: prev.boards.map((b) => (b.id === boardId ? { ...b, starred: nextStarred } : b)),
    }));
    if (firebaseUser) {
      runCloudOp(toggleCloudBoardFlag(boardId, 'starred', nextStarred));
    }
  };

  const handleToggleShareBoard = (boardId: string) => {
    if (!firebaseUser) {
      showToast('กรุณาเข้าสู่ระบบ Cloud Sync ก่อนเพื่อสร้างลิงก์แชร์สาธารณะ');
      void handleSignInGoogle();
      return;
    }

    const current = workspace.boards.find((b) => b.id === boardId);
    const nextPublic = !current?.isPublic;

    setWorkspace((prev) => ({
      ...prev,
      boards: prev.boards.map((b) =>
        b.id === boardId ? { ...b, isPublic: nextPublic, shared: nextPublic } : b
      ),
    }));

    runCloudOp(updateCloudBoardShare(boardId, nextPublic));

    if (nextPublic) {
      const shareUrl = `${window.location.origin}/?share=${boardId}`;
      navigator.clipboard?.writeText(shareUrl);
      showToast('เปิดแชร์สาธารณะและคัดลอกลิงก์เรียบร้อยแล้ว');
    } else {
      showToast('ปิดการแชร์สาธารณะของบอร์ดนี้แล้ว');
    }
  };

  const handleDropReorderBoard = (targetBoardId: string) => {
    if (!draggedBoardId || draggedBoardId === targetBoardId) return;

    const currentOrder = displayedBoards.map((b) => b.id);
    const fromIdx = currentOrder.indexOf(draggedBoardId);
    const toIdx = currentOrder.indexOf(targetBoardId);
    if (fromIdx === -1 || toIdx === -1) return;

    const nextOrder = [...currentOrder];
    const [moved] = nextOrder.splice(fromIdx, 1);
    nextOrder.splice(toIdx, 0, moved);

    const orderMap = new Map<string, number>();
    nextOrder.forEach((id, idx) => orderMap.set(id, idx));

    setWorkspace((prev) => ({
      ...prev,
      boards: prev.boards.map((b) =>
        orderMap.has(b.id) ? { ...b, sortOrder: orderMap.get(b.id)! } : b
      ),
    }));

    setDraggedBoardId(null);

    if (firebaseUser) {
      runCloudOp(updateCloudBoardSortOrders(nextOrder));
    }
    showToast('อัปเดตลำดับบอร์ดแล้ว');
  };

  const handleSetBoardStatus = (boardId: string, status: Board['status'], message: string) => {
    setWorkspace((prev) => ({
      ...prev,
      boards: prev.boards.map((b) => (b.id === boardId ? { ...b, status } : b)),
    }));
    if (firebaseUser) {
      runCloudOp(updateCloudBoardStatus(boardId, status));
    }
    showToast(message);
  };

  const handleDeleteBoardForever = (boardId: string) => {
    const target = workspace.boards.find((b) => b.id === boardId);
    setWorkspace((prev) => ({
      ...prev,
      boards: prev.boards.filter((b) => b.id !== boardId),
    }));
    if (firebaseUser && target) {
      runCloudOp(deleteCloudBoard(target));
    }
    showToast('ลบบอร์ดอย่างถาวรแล้ว');
  };

  const handleEmptyTrash = () => {
    const trashed = workspace.boards.filter((b) => b.status === 'trashed');
    setWorkspace((prev) => ({
      ...prev,
      boards: prev.boards.filter((b) => b.status !== 'trashed'),
    }));
    if (firebaseUser) {
      trashed.forEach((b) => runCloudOp(deleteCloudBoard(b)));
    }
    showToast('ล้างถังขยะเรียบร้อยแล้ว');
  };

  const handleExportBackup = () => {
    const json = pinoraRepository.exportWorkspaceJson(workspace);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pinora-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('ดาวน์โหลดไฟล์สำรองข้อมูล JSON แล้ว');
  };

  const handleImportBackup = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') return;
      const imported = pinoraRepository.importWorkspaceJson(reader.result);
      if (imported) {
        setWorkspace(imported);
        showToast('นำเข้าข้อมูลสำรองสำเร็จ');
      } else {
        showToast('ไฟล์สำรองไม่ถูกต้อง กรุณาเลือกไฟล์ JSON ของ Pinora');
      }
    };
    reader.readAsText(file);
  };

  const handleResetDemo = () => {
    const fresh = pinoraRepository.resetWorkspace();
    setWorkspace(fresh);
    setActiveNav('home');
    setActiveFilter('all');
    setSelectedTag(null);
    setSearchQuery('');
    showToast('รีเซ็ตข้อมูลตัวอย่างเรียบร้อยแล้ว');
  };

  const handleTogglePlan = () => {
    const nextPlan = workspace.user.plan === 'Pro' ? 'Free' : 'Pro';
    const nextLimit = nextPlan === 'Pro' ? 50 : 1;
    setWorkspace((prev) => ({
      ...prev,
      storageLimitGB: nextLimit,
      user: { ...prev.user, plan: nextPlan },
    }));
    if (firebaseUser) {
      runCloudOp(updateCloudUserPlan(firebaseUser.uid, nextPlan, nextLimit));
    }
    showToast('อัปเดตแพ็กเกจพื้นที่จัดเก็บแล้ว');
  };

  const handleSelectNav = (nav: NavSection) => {
    setActiveNav(nav);
    setActiveFilter('all');
    setSelectedTag(null);
  };

  const handleSelectFilter = (filter: QuickFilter) => {
    setActiveFilter(filter);
    setSelectedTag(null);
    if (activeNav === 'archive' || activeNav === 'trash') {
      setActiveNav('home');
    }
  };

  const handleSelectTag = (tag: string | null) => {
    setSelectedTag(tag);
    if (tag && (activeNav === 'archive' || activeNav === 'trash')) {
      setActiveNav('home');
    }
  };

  const handleExitShareView = () => {
    setShareBoardId(null);
    setSharedBoardData(null);
    const cleanUrl = window.location.pathname;
    window.history.replaceState({}, '', cleanUrl);
  };

  // Render Public Shared Board View if ?share=<boardId> is present
  if (shareBoardId) {
    return (
      <SharedBoardView
        board={sharedBoardData}
        loading={sharedBoardLoading}
        error={sharedBoardError}
        onExitShareView={handleExitShareView}
      />
    );
  }

  const showItemsGallery =
    (activeFilter !== 'all' || Boolean(selectedTag)) &&
    activeNav !== 'archive' &&
    activeNav !== 'trash';

  return (
    <div className="min-h-screen pinora-canvas flex text-[#1E1B2E]">
      {/* Left Navigation Sidebar */}
      <Sidebar
        activeNav={activeNav}
        activeFilter={activeFilter}
        selectedTag={selectedTag}
        popularTags={popularTags}
        onSelectNav={handleSelectNav}
        onSelectFilter={handleSelectFilter}
        onSelectTag={handleSelectTag}
        onNewBoard={() => setNewBoardOpen(true)}
        onOpenProModal={() => setProModalOpen(true)}
        counts={sidebarCounts}
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
      />

      {/* Right Main Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <TopBar
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onOpenCommandPalette={() => setCommandSearchOpen(true)}
          onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
          notifications={workspace.notifications}
          onMarkAllNotificationsRead={() =>
            setWorkspace((prev) => ({
              ...prev,
              notifications: prev.notifications.map((n) => ({ ...n, read: true })),
            }))
          }
          onClickNotification={(notif) => {
            setWorkspace((prev) => ({
              ...prev,
              notifications: prev.notifications.map((n) =>
                n.id === notif.id ? { ...n, read: true } : n
              ),
            }));
            if (notif.boardId) {
              setOpenBoardId(notif.boardId);
            }
          }}
          user={workspace.user}
          isCloudSignedIn={Boolean(firebaseUser)}
          cloudSyncing={cloudSyncing}
          onSignInGoogle={() => void handleSignInGoogle()}
          onSignOutGoogle={() => void handleSignOutGoogle()}
          onExportBackup={handleExportBackup}
          onImportBackup={handleImportBackup}
          onResetDemo={handleResetDemo}
          onOpenStorageModal={() => setProModalOpen(true)}
        />

        <main className="flex-1 px-4 sm:px-6 lg:px-8 pb-10 max-w-[1480px] w-full mx-auto">
          {/* Hero Banner on Home View */}
          {activeNav === 'home' && !showItemsGallery && (
            <HeroBanner
              boardCount={heroMetrics.boardCount}
              usedStorageMB={heroMetrics.usedStorageMB}
              storagePercent={heroMetrics.storagePercent}
              completedTasks={heroMetrics.completedTasks}
              totalTasks={heroMetrics.totalTasks}
              onCreateBoard={() => setNewBoardOpen(true)}
              onOpenStorageModal={() => setProModalOpen(true)}
            />
          )}

          {/* Contextual Section Header for Secondary Nav Views */}
          {activeNav !== 'home' && !showItemsGallery && (
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
              <div>
                <h1 className="text-2xl font-extrabold text-slate-800 tracking-tight">
                  {activeNav === 'my-boards' && 'My Boards'}
                  {activeNav === 'shared' && 'Shared with me'}
                  {activeNav === 'archive' && 'Archive'}
                  {activeNav === 'trash' && 'Trash'}
                </h1>
                <p className="text-xs text-slate-500 mt-0.5">
                  {activeNav === 'my-boards' && 'จัดการบอร์ดทั้งหมด ลากสลับตำแหน่ง ปักหมุด หรือติดดาวบอร์ดที่ใช้บ่อย'}
                  {activeNav === 'shared' && 'บอร์ดที่เปิดแชร์ลิงก์หรือใช้งานร่วมกับทีม'}
                  {activeNav === 'archive' && 'บอร์ดที่จัดเก็บไว้ สามารถกู้คืนกลับมาใช้งานได้ทุกเมื่อ'}
                  {activeNav === 'trash' && 'บอร์ดที่ถูกลบ สามารถกู้คืนหรือลบอย่างถาวร'}
                </p>
              </div>

              {activeNav === 'my-boards' && (
                <div className="flex items-center gap-1 p-1 rounded-xl bg-white/80 border border-violet-100 shadow-2xs">
                  {(
                    [
                      { id: 'all', label: 'All Boards' },
                      { id: 'pinned', label: 'Pinned' },
                      { id: 'starred', label: 'Starred' },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setMyBoardsSubFilter(tab.id)}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                        myBoardsSubFilter === tab.id
                          ? 'bg-[#EDE9FE] text-violet-700'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              )}

              {activeNav === 'trash' && displayedBoards.length > 0 && (
                <button
                  type="button"
                  onClick={handleEmptyTrash}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-50 text-rose-600 hover:bg-rose-100 text-xs font-semibold transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  ล้างถังขยะทั้งหมด
                </button>
              )}
            </div>
          )}

          {/* Active Search Notice */}
          {searchQuery.trim() && !showItemsGallery && (
            <div className="mb-4 flex items-center justify-between gap-2 text-xs text-slate-600">
              <span>
                ผลการค้นหาสำหรับ{' '}
                <strong className="text-violet-700">"{searchQuery}"</strong> — พบ{' '}
                <span className="font-bold tabular-nums">{displayedBoards.length}</span> บอร์ด
              </span>
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="font-semibold text-violet-600 hover:underline"
              >
                ล้างคำค้นหา
              </button>
            </div>
          )}

          {/* Quick Filter / Tag Gallery View vs Visual Board Masonry Grid */}
          {showItemsGallery ? (
            <FilteredItemsView
              activeFilter={activeFilter}
              selectedTag={selectedTag}
              searchQuery={searchQuery}
              boards={activeBoards}
              onResetFilter={() => {
                setActiveFilter('all');
                setSelectedTag(null);
              }}
              onSelectTag={handleSelectTag}
              onOpenBoard={(id) => setOpenBoardId(id)}
              onPreviewItem={(item, siblings, boardTitle) =>
                setLightboxState({ item, siblings, boardTitle })
              }
              onToggleTask={handleToggleTask}
              onDeleteItem={handleDeleteItem}
              onOpenUniversalSave={() => setUniversalSaveState({ open: true })}
            />
          ) : (
            <>
              {displayedBoards.length === 0 &&
              (activeNav === 'archive' || activeNav === 'trash' || searchQuery.trim()) ? (
                <div className="glass-card rounded-[24px] p-12 text-center max-w-lg mx-auto mt-6">
                  <div className="w-12 h-12 rounded-2xl bg-violet-100 text-violet-600 flex items-center justify-center mx-auto mb-3">
                    {activeNav === 'archive' ? (
                      <Archive className="w-6 h-6" />
                    ) : activeNav === 'trash' ? (
                      <Trash2 className="w-6 h-6" />
                    ) : (
                      <FolderOpen className="w-6 h-6" />
                    )}
                  </div>
                  <h2 className="text-base font-bold text-slate-800">
                    {activeNav === 'archive' && 'ยังไม่มีบอร์ดใน Archive'}
                    {activeNav === 'trash' && 'ถังขยะว่างเปล่า'}
                    {activeNav !== 'archive' &&
                      activeNav !== 'trash' &&
                      'ไม่พบบอร์ดที่ตรงกับคำค้นหา'}
                  </h2>
                  <p className="text-xs text-slate-500 mt-1.5">
                    {activeNav === 'archive' &&
                      'คุณสามารถจัดเก็บบอร์ดที่ยังไม่ใช้งานชั่วคราวได้ที่นี่'}
                    {activeNav === 'trash' && 'บอร์ดที่ถูกลบจะถูกเก็บไว้ที่นี่ก่อนลบถาวร'}
                    {activeNav !== 'archive' &&
                      activeNav !== 'trash' &&
                      'ลองใช้คำค้นหาอื่น หรือสร้างบอร์ดใหม่ได้เลย'}
                  </p>
                  {activeNav !== 'archive' && activeNav !== 'trash' && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setNewBoardOpen(true);
                      }}
                      className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#7C3AED] text-white text-xs font-semibold hover:bg-violet-700 transition-colors"
                    >
                      <Plus className="w-4 h-4" />
                      สร้างบอร์ดใหม่
                    </button>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 items-start">
                  {displayedBoards.map((board) => (
                    <BoardCard
                      key={board.id}
                      board={board}
                      draggableBoard={activeNav === 'home' || activeNav === 'my-boards'}
                      onDragStartBoard={(id) => setDraggedBoardId(id)}
                      onDropOnBoard={handleDropReorderBoard}
                      onOpenBoard={(id) => setOpenBoardId(id)}
                      onQuickAddItem={(id) =>
                        setUniversalSaveState({ open: true, boardId: id, payload: null })
                      }
                      onToggleTask={handleToggleTask}
                      onTogglePin={handleTogglePin}
                      onToggleStar={handleToggleStar}
                      onArchiveBoard={(id) =>
                        handleSetBoardStatus(id, 'archived', 'ย้ายบอร์ดไปที่ Archive แล้ว')
                      }
                      onTrashBoard={(id) =>
                        handleSetBoardStatus(id, 'trashed', 'ย้ายบอร์ดไปที่ถังขยะแล้ว')
                      }
                      onRestoreBoard={(id) =>
                        handleSetBoardStatus(id, 'active', 'กู้คืนบอร์ดกลับมาใช้งานแล้ว')
                      }
                      onDeleteForever={handleDeleteBoardForever}
                    />
                  ))}

                  {/* Universal Save Dropzone Card on Active Board Views */}
                  {(activeNav === 'home' || activeNav === 'my-boards' || activeNav === 'shared') && (
                    <AddNewCardTile
                      onOpenUniversalSave={(payload) =>
                        setUniversalSaveState({ open: true, payload: payload || null })
                      }
                    />
                  )}
                </div>
              )}
            </>
          )}
        </main>
      </div>

      {/* Board Detail Workspace Modal */}
      <BoardDetailModal
        board={openBoard}
        allActiveBoards={activeBoards}
        isCloudSignedIn={Boolean(firebaseUser)}
        onClose={() => setOpenBoardId(null)}
        onRenameBoard={handleRenameBoard}
        onToggleTask={handleToggleTask}
        onAddTask={handleAddTask}
        onDeleteTask={handleDeleteTask}
        onDeleteItem={handleDeleteItem}
        onMoveItem={handleMoveItem}
        onPreviewItem={(item, siblings, boardTitle) =>
          setLightboxState({ item, siblings, boardTitle })
        }
        onSelectTag={handleSelectTag}
        onToggleShareBoard={handleToggleShareBoard}
        onOpenQuickAdd={(boardId) =>
          setUniversalSaveState({ open: true, boardId, payload: null })
        }
        onTogglePin={handleTogglePin}
        onToggleStar={handleToggleStar}
        onArchiveBoard={(id) =>
          handleSetBoardStatus(id, 'archived', 'ย้ายบอร์ดไปที่ Archive แล้ว')
        }
        onTrashBoard={(id) =>
          handleSetBoardStatus(id, 'trashed', 'ย้ายบอร์ดไปที่ถังขยะแล้ว')
        }
        onRestoreBoard={(id) =>
          handleSetBoardStatus(id, 'active', 'กู้คืนบอร์ดกลับมาใช้งานแล้ว')
        }
      />

      {/* Fullscreen Media Lightbox, Embedded YouTube/Vimeo Player & Note Reader */}
      <MediaLightboxModal
        item={lightboxState.item}
        siblings={lightboxState.siblings}
        boardTitle={lightboxState.boardTitle}
        onClose={() => setLightboxState({ item: null, siblings: [], boardTitle: '' })}
        onNavigate={(nextItem) => setLightboxState((prev) => ({ ...prev, item: nextItem }))}
        onUpdateItem={handleUpdateItem}
      />

      {/* Universal Save Modal */}
      <UniversalSaveModal
        open={universalSaveState.open}
        boards={workspace.boards}
        defaultBoardId={universalSaveState.boardId}
        initialPayload={universalSaveState.payload}
        isCloudSignedIn={Boolean(firebaseUser)}
        onClose={() => setUniversalSaveState({ open: false })}
        onSaveItem={handleSaveItem}
        onSaveTask={handleAddTask}
      />

      {/* New Board Modal */}
      <NewBoardModal
        open={newBoardOpen}
        onClose={() => setNewBoardOpen(false)}
        onCreateBoard={handleCreateBoard}
      />

      {/* Ctrl+K Global Command Search */}
      <CommandSearchModal
        open={commandSearchOpen}
        boards={workspace.boards}
        initialQuery={searchQuery}
        onClose={() => setCommandSearchOpen(false)}
        onSelectBoard={(id) => setOpenBoardId(id)}
        onToggleTask={handleToggleTask}
        onCreateBoard={() => setNewBoardOpen(true)}
        onUniversalSave={() => setUniversalSaveState({ open: true })}
      />

      {/* Pro & Storage Modal */}
      <ProStorageModal
        open={proModalOpen}
        boards={workspace.boards}
        usedStorageMB={heroMetrics.usedStorageMB}
        storageLimitGB={workspace.storageLimitGB}
        plan={workspace.user.plan}
        onClose={() => setProModalOpen(false)}
        onTogglePlan={handleTogglePlan}
        onExportBackup={handleExportBackup}
        onEmptyTrash={handleEmptyTrash}
      />

      {/* Subtle Floating Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-2xl bg-[#1E1B2E]/92 text-white text-xs font-semibold shadow-[0_14px_34px_-10px_rgba(30,27,46,0.45)] backdrop-blur-md border border-white/15"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
