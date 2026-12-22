import React, { useState } from 'react';
import { UploadCloud, X } from 'lucide-react';
import { COVER_PRESET_OPTIONS } from '../data/seedData';
import { BoardIconKey, BoardLayout } from '../types/pinora';
import { BoardIcon } from './BoardIcon';

interface NewBoardModalProps {
  open: boolean;
  onClose: () => void;
  onCreateBoard: (payload: {
    title: string;
    description: string;
    icon: BoardIconKey;
    layout: BoardLayout;
    coverImage?: string;
    initialTasks: string[];
  }) => void;
}

const ICON_OPTIONS: BoardIconKey[] = [
  'bookmark',
  'briefcase',
  'graduation',
  'lightbulb',
  'plane',
  'gamepad',
  'heart',
  'play',
  'camera',
  'code',
];

const LAYOUT_OPTIONS: Array<{ id: BoardLayout; label: string; desc: string }> = [
  { id: 'cover', label: 'Cover + Checklist', desc: 'ภาพปกพร้อมแถบความคืบหน้า' },
  { id: 'featured', label: 'Featured Banner', desc: 'การ์ดเด่นพร้อมข้อความทับภาพ' },
  { id: 'video', label: 'Video & Learning', desc: 'เหมาะกับคอร์สเรียนและวิดีโอ' },
  { id: 'collage-grid', label: 'Photo Collage', desc: 'รวมภาพสวยแบบกริด 2x2' },
];

export const NewBoardModal: React.FC<NewBoardModalProps> = ({
  open,
  onClose,
  onCreateBoard,
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [icon, setIcon] = useState<BoardIconKey>('bookmark');
  const [layout, setLayout] = useState<BoardLayout>('cover');
  const [coverImage, setCoverImage] = useState<string>(COVER_PRESET_OPTIONS[0].url);
  const [tasksRaw, setTasksRaw] = useState('');

  if (!open) return null;

  const handleUploadCover = (file: File) => {
    if (!file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCoverImage(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const initialTasks = tasksRaw
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    onCreateBoard({
      title: title.trim(),
      description: description.trim(),
      icon,
      layout,
      coverImage: coverImage || undefined,
      initialTasks,
    });

    setTitle('');
    setDescription('');
    setTasksRaw('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Create New Board"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-[26px] bg-white/96 backdrop-blur-2xl border border-white shadow-[0_30px_70px_-20px_rgba(30,27,46,0.35)]"
      >
        <div className="px-6 py-4 border-b border-violet-100 flex items-center justify-between bg-gradient-to-r from-[#FAF8FF] to-white sticky top-0 z-10">
          <div>
            <h2 className="text-base font-extrabold text-slate-800">สร้างบอร์ดใหม่</h2>
            <p className="text-xs text-slate-500">จัดหมวดหมู่ลิงก์ รูปภาพ และงานให้เป็นระเบียบ</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              ชื่อบอร์ด
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="เช่น Reading List, Design System, ทริปเชียงใหม่..."
              required
              autoFocus
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-violet-400"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              คำอธิบายสั้นๆ (ไม่บังคับ)
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="เก็บอะไรไว้ในบอร์ดนี้..."
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-violet-400"
            />
          </div>

          {/* Icon Selector */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              ไอคอนหมวดหมู่
            </label>
            <div className="flex flex-wrap gap-2">
              {ICON_OPTIONS.map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setIcon(key)}
                  className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all ${
                    icon === key
                      ? 'bg-[#EDE9FE] ring-2 ring-[#7C3AED] scale-105'
                      : 'bg-slate-50 hover:bg-violet-50'
                  }`}
                >
                  <BoardIcon icon={key} className="w-4 h-4" />
                </button>
              ))}
            </div>
          </div>

          {/* Layout Selector */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              รูปแบบการ์ดบอร์ด
            </label>
            <div className="grid grid-cols-2 gap-2">
              {LAYOUT_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setLayout(opt.id)}
                  className={`p-3 rounded-xl border text-left transition-all ${
                    layout === opt.id
                      ? 'border-[#7C3AED] bg-violet-50/70'
                      : 'border-slate-200 hover:border-violet-200 bg-white'
                  }`}
                >
                  <div className="text-xs font-bold text-slate-800">{opt.label}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">{opt.desc}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Cover Image Picker */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-slate-700">เลือกภาพปกบอร์ด</label>
              <label className="inline-flex items-center gap-1 text-xs font-semibold text-violet-600 hover:text-violet-800 cursor-pointer">
                <UploadCloud className="w-3.5 h-3.5" />
                อัปโหลดภาพเอง
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleUploadCover(f);
                  }}
                />
              </label>
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {COVER_PRESET_OPTIONS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => setCoverImage(preset.url)}
                  className={`relative h-14 rounded-xl overflow-hidden transition-all ${
                    coverImage === preset.url
                      ? 'ring-2 ring-[#7C3AED] ring-offset-2'
                      : 'opacity-80 hover:opacity-100'
                  }`}
                  title={preset.label}
                >
                  <img
                    src={preset.url}
                    alt={preset.label}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          </div>

          {/* Initial Checklist */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Checklist เริ่มต้น (พิมพ์แยกบรรทัด ไม่บังคับ)
            </label>
            <textarea
              rows={3}
              value={tasksRaw}
              onChange={(e) => setTasksRaw(e.target.value)}
              placeholder={'รวบรวมลิงก์อ้างอิง\nจัดหมวดหมู่ไฟล์\nสรุปโน้ตสำคัญ'}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-violet-400 resize-none"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#7C5DFA] to-[#684AF2] text-white text-xs font-semibold shadow-md shadow-violet-500/25 hover:brightness-105 transition-all"
            >
              สร้างบอร์ดเลย
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
