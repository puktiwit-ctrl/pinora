import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { Board, BoardIconKey, BoardLayout, BoardStatus, ChecklistTask, SavedItem } from '../types/pinora';

const VALID_ICONS = new Set<BoardIconKey>([
  'gamepad', 'plane', 'graduation', 'briefcase', 'lightbulb', 'play',
  'heart', 'bookmark', 'folder', 'camera', 'music', 'code',
]);

const VALID_LAYOUTS = new Set<BoardLayout>([
  'featured', 'collage-grid', 'video', 'cover', 'collage-asym', 'media-mix', 'lifestyle',
]);

const VALID_STATUSES = new Set<BoardStatus>(['active', 'archived', 'trashed']);

export function normalizeTags(tags?: string[]): string[] {
  if (!Array.isArray(tags)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of tags) {
    const cleaned = String(raw || '')
      .trim()
      .replace(/^#+/, '')
      .toLowerCase()
      .slice(0, 32);
    if (cleaned && !seen.has(cleaned)) {
      seen.add(cleaned);
      out.push(cleaned);
    }
    if (out.length >= 10) break;
  }
  return out;
}

function safeFirestoreUrl(url?: string, maxLen = 1000): string | undefined {
  if (!url) return undefined;
  const trimmed = url.trim();
  if (!trimmed) return undefined;
  // Never write large base64 data URIs to Firestore
  if (trimmed.startsWith('data:')) return undefined;
  return trimmed.slice(0, maxLen);
}

function formatRelativeTime(ts?: Timestamp | string): string {
  let dateMs = Date.now();
  if (ts instanceof Timestamp) {
    dateMs = ts.toMillis();
  } else if (typeof ts === 'string') {
    const parsed = Date.parse(ts);
    if (!Number.isNaN(parsed)) dateMs = parsed;
  }
  const diffMin = Math.max(0, Math.floor((Date.now() - dateMs) / 60000));
  if (diffMin < 2) return 'Updated just now';
  if (diffMin < 60) return `Updated ${diffMin}m ago`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `Updated ${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  return `Updated ${diffDays}d ago`;
}

function toIsoString(ts?: Timestamp | string): string {
  if (ts instanceof Timestamp) return ts.toDate().toISOString();
  if (typeof ts === 'string' && ts) return ts;
  return new Date().toISOString();
}

export function isValidFirestoreId(id: string): boolean {
  return /^[a-zA-Z0-9_-]{1,128}$/.test(id);
}

function buildBoardPayload(uid: string, board: Board, sortOrder: number) {
  const payload: Record<string, unknown> = {
    ownerId: uid,
    title: (board.title || 'Untitled Board').trim().slice(0, 120),
    description: (board.description || '').trim().slice(0, 400),
    icon: VALID_ICONS.has(board.icon) ? board.icon : 'bookmark',
    layout: VALID_LAYOUTS.has(board.layout) ? board.layout : 'cover',
    status: VALID_STATUSES.has(board.status) ? board.status : 'active',
    isPublic: Boolean(board.isPublic),
    shared: Boolean(board.shared),
    pinned: Boolean(board.pinned),
    starred: Boolean(board.starred),
    sortOrder: Math.max(-100000, Math.min(100000, Number.isFinite(sortOrder) ? sortOrder : 0)),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const coverImage = safeFirestoreUrl(board.coverImage);
  if (coverImage) payload.coverImage = coverImage;
  if (board.coverHeadline) payload.coverHeadline = board.coverHeadline.slice(0, 120);
  if (board.coverSubtitle) payload.coverSubtitle = board.coverSubtitle.slice(0, 200);
  const thumb = safeFirestoreUrl(board.thumbnailImage);
  if (thumb) payload.thumbnailImage = thumb;
  if (board.videoDuration) payload.videoDuration = board.videoDuration.slice(0, 20);
  if (board.featuredTitle) payload.featuredTitle = board.featuredTitle.slice(0, 160);

  return payload;
}

function buildItemPayload(uid: string, boardId: string, item: Omit<SavedItem, 'id' | 'boardId' | 'createdAt'>) {
  const payload: Record<string, unknown> = {
    ownerId: uid,
    boardId,
    type: item.type,
    title: (item.title || 'Saved Item').trim().slice(0, 200),
    tags: normalizeTags(item.tags),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (item.subtitle) payload.subtitle = item.subtitle.trim().slice(0, 400);
  const safeUrl = safeFirestoreUrl(item.url);
  if (safeUrl) payload.url = safeUrl;
  if (item.domain) payload.domain = item.domain.trim().slice(0, 160);
  if (item.content) payload.content = item.content.slice(0, 5000);
  const safeImage = safeFirestoreUrl(item.imageUrl);
  if (safeImage) payload.imageUrl = safeImage;
  if (item.scenicPreset) payload.scenicPreset = item.scenicPreset.slice(0, 40);
  if (item.duration) payload.duration = item.duration.slice(0, 20);
  if (item.fileName) payload.fileName = item.fileName.trim().slice(0, 200);
  if (typeof item.fileSizeMB === 'number' && Number.isFinite(item.fileSizeMB)) {
    payload.fileSizeMB = Math.max(0, Math.min(2048, item.fileSizeMB));
  }

  return payload;
}

function buildTaskPayload(uid: string, boardId: string, text: string, completed = false) {
  return {
    ownerId: uid,
    boardId,
    text: text.trim().slice(0, 240) || 'Task',
    completed: Boolean(completed),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
}

export async function ensureUserProfileAndInitialSync(
  uid: string,
  displayName: string,
  seedBoards: Board[]
): Promise<{ plan: 'Free' | 'Pro'; storageLimitGB: number }> {
  const userPath = `users/${uid}`;
  const userRef = doc(db, 'users', uid);

  try {
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      const data = snap.data();
      return {
        plan: data.plan === 'Pro' ? 'Pro' : 'Free',
        storageLimitGB: typeof data.storageLimitGB === 'number' ? data.storageLimitGB : 1,
      };
    }

    // First-time user: create profile sentinel
    await setDoc(userRef, {
      uid,
      displayName: (displayName || 'Pinora User').slice(0, 100),
      plan: 'Free',
      storageLimitGB: 1,
      seeded: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    // Guarded one-time seed: up to 7 starter boards (Batch 1: boards, Batch 2: items & tasks)
    const boardsToSeed = seedBoards.slice(0, 7);
    const idMap = new Map<string, string>();

    const boardBatch = writeBatch(db);
    boardsToSeed.forEach((b, index) => {
      const cloudBoardId = `b_${uid.slice(0, 8)}_${index}_${Date.now().toString(36)}`;
      idMap.set(b.id, cloudBoardId);
      boardBatch.set(doc(db, 'boards', cloudBoardId), buildBoardPayload(uid, b, index));
    });
    await boardBatch.commit();

    const childBatch = writeBatch(db);
    boardsToSeed.forEach((b) => {
      const cloudBoardId = idMap.get(b.id);
      if (!cloudBoardId) return;

      b.items.slice(0, 12).forEach((item, idx) => {
        const itemId = `i_${idx}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
        childBatch.set(
          doc(db, 'boards', cloudBoardId, 'items', itemId),
          buildItemPayload(uid, cloudBoardId, item)
        );
      });

      b.tasks.slice(0, 10).forEach((task, idx) => {
        const taskId = `t_${idx}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
        childBatch.set(
          doc(db, 'boards', cloudBoardId, 'tasks', taskId),
          buildTaskPayload(uid, cloudBoardId, task.text, task.completed)
        );
      });
    });
    await childBatch.commit();

    return { plan: 'Free', storageLimitGB: 1 };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

async function fetchBoardChildren(boardId: string): Promise<{ items: SavedItem[]; tasks: ChecklistTask[] }> {
  const itemsPath = `boards/${boardId}/items`;
  const tasksPath = `boards/${boardId}/tasks`;
  try {
    const [itemsSnap, tasksSnap] = await Promise.all([
      getDocs(query(collection(db, 'boards', boardId, 'items'), limit(100))),
      getDocs(query(collection(db, 'boards', boardId, 'tasks'), limit(100))),
    ]);

    const items: SavedItem[] = itemsSnap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          boardId,
          type: data.type,
          title: data.title,
          subtitle: data.subtitle,
          url: data.url,
          domain: data.domain,
          content: data.content,
          imageUrl: data.imageUrl,
          scenicPreset: data.scenicPreset,
          duration: data.duration,
          fileName: data.fileName,
          fileSizeMB: data.fileSizeMB,
          tags: Array.isArray(data.tags) ? data.tags : [],
          createdAt: toIsoString(data.createdAt),
        } as SavedItem;
      })
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));

    const tasks: ChecklistTask[] = tasksSnap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          text: data.text,
          completed: Boolean(data.completed),
          createdAt: toIsoString(data.createdAt),
        };
      })
      .sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt));

    return { items, tasks };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `${itemsPath} | ${tasksPath}`);
  }
}

export function subscribeUserBoards(
  uid: string,
  onBoardsUpdate: (boards: Board[]) => void,
  onError: (err: Error) => void
): () => void {
  const path = 'boards';
  const q = query(collection(db, 'boards'), where('ownerId', '==', uid), limit(50));

  return onSnapshot(
    q,
    async (snapshot) => {
      try {
        const hydrated = await Promise.all(
          snapshot.docs.map(async (docSnap) => {
            const data = docSnap.data();
            const { items, tasks } = await fetchBoardChildren(docSnap.id);
            return {
              id: docSnap.id,
              ownerId: data.ownerId,
              title: data.title,
              description: data.description || '',
              icon: data.icon || 'bookmark',
              layout: data.layout || 'cover',
              status: data.status || 'active',
              isPublic: Boolean(data.isPublic),
              shared: Boolean(data.shared),
              pinned: Boolean(data.pinned),
              starred: Boolean(data.starred),
              sortOrder: typeof data.sortOrder === 'number' ? data.sortOrder : 0,
              coverImage: data.coverImage,
              coverHeadline: data.coverHeadline,
              coverSubtitle: data.coverSubtitle,
              thumbnailImage: data.thumbnailImage,
              videoDuration: data.videoDuration,
              featuredTitle: data.featuredTitle,
              updatedLabel: formatRelativeTime(data.updatedAt),
              updatedAt: toIsoString(data.updatedAt),
              createdAt: toIsoString(data.createdAt),
              items,
              tasks,
            } as Board;
          })
        );

        hydrated.sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
        onBoardsUpdate(hydrated);
      } catch (err) {
        onError(err instanceof Error ? err : new Error(String(err)));
      }
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function fetchPublicSharedBoard(boardId: string): Promise<Board | null> {
  if (!isValidFirestoreId(boardId)) return null;
  const path = `boards/${boardId}`;
  try {
    const snap = await getDoc(doc(db, 'boards', boardId));
    if (!snap.exists()) return null;
    const data = snap.data();
    const { items, tasks } = await fetchBoardChildren(boardId);
    return {
      id: snap.id,
      ownerId: data.ownerId,
      title: data.title,
      description: data.description || '',
      icon: data.icon || 'bookmark',
      layout: data.layout || 'cover',
      status: data.status || 'active',
      isPublic: Boolean(data.isPublic),
      shared: Boolean(data.shared),
      pinned: Boolean(data.pinned),
      starred: Boolean(data.starred),
      sortOrder: typeof data.sortOrder === 'number' ? data.sortOrder : 0,
      coverImage: data.coverImage,
      coverHeadline: data.coverHeadline,
      coverSubtitle: data.coverSubtitle,
      thumbnailImage: data.thumbnailImage,
      videoDuration: data.videoDuration,
      featuredTitle: data.featuredTitle,
      updatedLabel: formatRelativeTime(data.updatedAt),
      updatedAt: toIsoString(data.updatedAt),
      createdAt: toIsoString(data.createdAt),
      items,
      tasks,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function createCloudBoard(
  uid: string,
  board: Board,
  sortOrder: number
): Promise<void> {
  const path = `boards/${board.id}`;
  try {
    await setDoc(doc(db, 'boards', board.id), buildBoardPayload(uid, board, sortOrder));

    if (board.items.length > 0 || board.tasks.length > 0) {
      const batch = writeBatch(db);
      board.items.forEach((item) => {
        batch.set(
          doc(db, 'boards', board.id, 'items', item.id),
          buildItemPayload(uid, board.id, item)
        );
      });
      board.tasks.forEach((task) => {
        batch.set(
          doc(db, 'boards', board.id, 'tasks', task.id),
          buildTaskPayload(uid, board.id, task.text, task.completed)
        );
      });
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateCloudBoardMeta(
  boardId: string,
  title: string,
  description: string
): Promise<void> {
  const path = `boards/${boardId}`;
  try {
    await updateDoc(doc(db, 'boards', boardId), {
      title: title.trim().slice(0, 120),
      description: description.trim().slice(0, 400),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleCloudBoardFlag(
  boardId: string,
  field: 'pinned' | 'starred',
  value: boolean
): Promise<void> {
  const path = `boards/${boardId}`;
  try {
    await updateDoc(doc(db, 'boards', boardId), {
      [field]: value,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateCloudBoardShare(
  boardId: string,
  isPublic: boolean
): Promise<void> {
  const path = `boards/${boardId}`;
  try {
    await updateDoc(doc(db, 'boards', boardId), {
      isPublic,
      shared: isPublic,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateCloudBoardStatus(
  boardId: string,
  status: BoardStatus
): Promise<void> {
  const path = `boards/${boardId}`;
  try {
    await updateDoc(doc(db, 'boards', boardId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateCloudBoardSortOrders(
  orderedBoardIds: string[]
): Promise<void> {
  const path = 'boards';
  try {
    const batch = writeBatch(db);
    orderedBoardIds.forEach((id, index) => {
      batch.update(doc(db, 'boards', id), {
        sortOrder: index,
        updatedAt: serverTimestamp(),
      });
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCloudBoard(board: Board): Promise<void> {
  const path = `boards/${board.id}`;
  try {
    const batch = writeBatch(db);
    board.items.forEach((i) => batch.delete(doc(db, 'boards', board.id, 'items', i.id)));
    board.tasks.forEach((t) => batch.delete(doc(db, 'boards', board.id, 'tasks', t.id)));
    batch.delete(doc(db, 'boards', board.id));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createCloudItem(
  uid: string,
  boardId: string,
  itemId: string,
  itemData: Omit<SavedItem, 'id' | 'boardId' | 'createdAt'>
): Promise<void> {
  const path = `boards/${boardId}/items/${itemId}`;
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'boards', boardId, 'items', itemId), buildItemPayload(uid, boardId, itemData));
    batch.update(doc(db, 'boards', boardId), { updatedAt: serverTimestamp() });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateCloudItem(
  boardId: string,
  itemId: string,
  updates: { title?: string; subtitle?: string; content?: string; tags?: string[] }
): Promise<void> {
  const path = `boards/${boardId}/items/${itemId}`;
  try {
    const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (updates.title !== undefined) payload.title = updates.title.trim().slice(0, 200);
    if (updates.subtitle !== undefined) payload.subtitle = updates.subtitle.trim().slice(0, 400);
    if (updates.content !== undefined) payload.content = updates.content.slice(0, 5000);
    if (updates.tags !== undefined) payload.tags = normalizeTags(updates.tags);

    const batch = writeBatch(db);
    batch.update(doc(db, 'boards', boardId, 'items', itemId), payload);
    batch.update(doc(db, 'boards', boardId), { updatedAt: serverTimestamp() });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCloudItem(boardId: string, itemId: string): Promise<void> {
  const path = `boards/${boardId}/items/${itemId}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'boards', boardId, 'items', itemId));
    batch.update(doc(db, 'boards', boardId), { updatedAt: serverTimestamp() });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function moveCloudItem(
  uid: string,
  fromBoardId: string,
  toBoardId: string,
  item: SavedItem
): Promise<void> {
  const path = `boards/${toBoardId}/items/${item.id}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'boards', fromBoardId, 'items', item.id));
    batch.set(doc(db, 'boards', toBoardId, 'items', item.id), buildItemPayload(uid, toBoardId, item));
    batch.update(doc(db, 'boards', fromBoardId), { updatedAt: serverTimestamp() });
    batch.update(doc(db, 'boards', toBoardId), { updatedAt: serverTimestamp() });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function createCloudTask(
  uid: string,
  boardId: string,
  taskId: string,
  text: string
): Promise<void> {
  const path = `boards/${boardId}/tasks/${taskId}`;
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'boards', boardId, 'tasks', taskId), buildTaskPayload(uid, boardId, text, false));
    batch.update(doc(db, 'boards', boardId), { updatedAt: serverTimestamp() });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function toggleCloudTask(
  boardId: string,
  taskId: string,
  completed: boolean
): Promise<void> {
  const path = `boards/${boardId}/tasks/${taskId}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'boards', boardId, 'tasks', taskId), {
      completed,
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'boards', boardId), { updatedAt: serverTimestamp() });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCloudTask(boardId: string, taskId: string): Promise<void> {
  const path = `boards/${boardId}/tasks/${taskId}`;
  try {
    await deleteDoc(doc(db, 'boards', boardId, 'tasks', taskId));
    await updateDoc(doc(db, 'boards', boardId), { updatedAt: serverTimestamp() });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function updateCloudUserPlan(
  uid: string,
  plan: 'Free' | 'Pro',
  storageLimitGB: number
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      plan,
      storageLimitGB,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
