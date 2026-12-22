import React from 'react';
import {
  Bookmark,
  Briefcase,
  Camera,
  Code2,
  Folder,
  Gamepad2,
  GraduationCap,
  Heart,
  Lightbulb,
  Music,
  Plane,
  PlaySquare,
} from 'lucide-react';
import { BoardIconKey } from '../types/pinora';

interface BoardIconProps {
  icon: BoardIconKey;
  className?: string;
}

const ICON_COLOR_MAP: Record<BoardIconKey, string> = {
  gamepad: 'text-indigo-700',
  plane: 'text-sky-500',
  graduation: 'text-slate-800',
  briefcase: 'text-amber-700',
  lightbulb: 'text-amber-500',
  play: 'text-indigo-900',
  heart: 'text-rose-500',
  bookmark: 'text-violet-600',
  folder: 'text-violet-600',
  camera: 'text-pink-600',
  music: 'text-fuchsia-600',
  code: 'text-emerald-600',
};

export const BoardIcon: React.FC<BoardIconProps> = ({ icon, className = 'w-4 h-4' }) => {
  const color = ICON_COLOR_MAP[icon] ?? 'text-violet-600';
  const combined = `${className} ${color} shrink-0`;

  switch (icon) {
    case 'gamepad':
      return <Gamepad2 className={combined} />;
    case 'plane':
      return <Plane className={combined} />;
    case 'graduation':
      return <GraduationCap className={combined} />;
    case 'briefcase':
      return <Briefcase className={combined} />;
    case 'lightbulb':
      return <Lightbulb className={combined} />;
    case 'play':
      return <PlaySquare className={combined} />;
    case 'heart':
      return <Heart className={`${combined} fill-rose-500/90`} />;
    case 'folder':
      return <Folder className={combined} />;
    case 'camera':
      return <Camera className={combined} />;
    case 'music':
      return <Music className={combined} />;
    case 'code':
      return <Code2 className={combined} />;
    case 'bookmark':
    default:
      return <Bookmark className={combined} />;
  }
};
