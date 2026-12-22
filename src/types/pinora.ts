export type ItemType = 'image' | 'video' | 'file' | 'link' | 'note' | 'task';

export type BoardLayout =
  | 'featured'
  | 'collage-grid'
  | 'video'
  | 'cover'
  | 'collage-asym'
  | 'media-mix'
  | 'lifestyle';

export type BoardIconKey =
  | 'gamepad'
  | 'plane'
  | 'graduation'
  | 'briefcase'
  | 'lightbulb'
  | 'play'
  | 'heart'
  | 'bookmark'
  | 'folder'
  | 'camera'
  | 'music'
  | 'code';

export type NavSection = 'home' | 'my-boards' | 'shared' | 'archive' | 'trash';

export type QuickFilter = 'all' | 'image' | 'video' | 'file' | 'link' | 'task';

export type BoardStatus = 'active' | 'archived' | 'trashed';

export type ScenicPreset =
  | 'torii-twilight'
  | 'alpine-lake'
  | 'fuji-spring'
  | 'pink-peonies'
  | 'tokyo-neon-rain'
  | 'sunset-clouds'
  | 'cosmic-orb';

export interface ChecklistTask {
  id: string;
  text: string;
  completed: boolean;
  createdAt: string;
}

export interface SavedItem {
  id: string;
  boardId: string;
  type: Exclude<ItemType, 'task'>;
  title: string;
  subtitle?: string;
  url?: string;
  domain?: string;
  content?: string;
  imageUrl?: string;
  imagePosition?: string;
  scenicPreset?: ScenicPreset;
  duration?: string;
  fileName?: string;
  fileSizeMB?: number;
  tags?: string[];
  createdAt: string;
}

export interface Collaborator {
  id: string;
  name: string;
  initials: string;
  bgClass: string;
  avatar?: string;
}

export interface Board {
  id: string;
  ownerId?: string;
  title: string;
  description?: string;
  icon: BoardIconKey;
  layout: BoardLayout;
  status: BoardStatus;
  isPublic?: boolean;
  shared?: boolean;
  pinned?: boolean;
  starred?: boolean;
  sortOrder?: number;
  coverImage?: string;
  coverHeadline?: string;
  coverSubtitle?: string;
  thumbnailImage?: string;
  videoDuration?: string;
  featuredTitle?: string;
  collaborators?: Collaborator[];
  extraCollaborators?: number;
  updatedLabel: string;
  updatedAt: string;
  createdAt: string;
  tasks: ChecklistTask[];
  items: SavedItem[];
}

export interface ActivityNotification {
  id: string;
  title: string;
  detail: string;
  timeLabel: string;
  read: boolean;
  boardId?: string;
}

export interface PinoraWorkspaceState {
  version: number;
  boards: Board[];
  notifications: ActivityNotification[];
  storageLimitGB: number;
  user: {
    name: string;
    handle: string;
    plan: 'Free' | 'Pro';
    avatar: string;
  };
}
