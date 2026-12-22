import React, { useState } from 'react';
import { Plus, UploadCloud } from 'lucide-react';

export interface DroppedPayload {
  type: 'image' | 'file' | 'link' | 'note';
  title?: string;
  url?: string;
  content?: string;
  imageUrl?: string;
  fileName?: string;
  fileSizeMB?: number;
}

interface AddNewCardTileProps {
  onOpenUniversalSave: (payload?: DroppedPayload) => void;
}

export const AddNewCardTile: React.FC<AddNewCardTileProps> = ({ onOpenUniversalSave }) => {
  const [isDragging, setIsDragging] = useState(false);

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      const file = files[0];
      const sizeMB = Number(Math.max(0.1, file.size / (1024 * 1024)).toFixed(1));

      if (file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = () => {
          onOpenUniversalSave({
            type: 'image',
            title: file.name.replace(/\.[^/.]+$/, ''),
            imageUrl: typeof reader.result === 'string' ? reader.result : undefined,
            fileName: file.name,
            fileSizeMB: sizeMB,
          });
        };
        reader.readAsDataURL(file);
        return;
      }

      onOpenUniversalSave({
        type: 'file',
        title: file.name,
        fileName: file.name,
        fileSizeMB: sizeMB,
      });
      return;
    }

    const droppedUrl = e.dataTransfer.getData('text/uri-list') || e.dataTransfer.getData('text/plain');
    if (droppedUrl && droppedUrl.trim()) {
      const trimmed = droppedUrl.trim();
      const isUrl = /^https?:\/\//i.test(trimmed);
      if (isUrl) {
        onOpenUniversalSave({
          type: 'link',
          url: trimmed,
          title: trimmed.replace(/^https?:\/\/(www\.)?/i, '').split('/')[0],
        });
      } else {
        onOpenUniversalSave({
          type: 'note',
          title: trimmed.slice(0, 42),
          content: trimmed,
        });
      }
      return;
    }

    onOpenUniversalSave();
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onOpenUniversalSave()}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onOpenUniversalSave();
        }
      }}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`rounded-[22px] border-2 border-dashed min-h-[218px] p-6 flex flex-col items-center justify-center text-center transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 ${
        isDragging
          ? 'border-[#7C3AED] bg-violet-100/75 scale-[1.01] shadow-[0_14px_34px_-12px_rgba(124,58,237,0.3)]'
          : 'border-violet-200/95 bg-white/50 hover:bg-white/80 hover:border-violet-400'
      }`}
    >
      <div
        className={`w-12 h-12 rounded-full flex items-center justify-center mb-3.5 transition-transform ${
          isDragging
            ? 'bg-[#7C3AED] text-white scale-110 shadow-lg'
            : 'bg-gradient-to-br from-[#7C5DFA] to-[#684AF2] text-white shadow-[0_10px_22px_-8px_rgba(124,58,237,0.6)]'
        }`}
      >
        {isDragging ? <UploadCloud className="w-6 h-6" /> : <Plus className="w-6 h-6 stroke-[2.5]" />}
      </div>

      <h3 className="text-[15.5px] font-bold text-slate-800">
        {isDragging ? 'วางไฟล์หรือลิงก์ตรงนี้เลย!' : 'Add New Card'}
      </h3>
      <p className="text-[12.5px] text-slate-500 mt-1 max-w-[210px] leading-relaxed">
        {isDragging
          ? 'รองรับรูปภาพ ไฟล์เอกสาร ลิงก์ และข้อความโน้ต'
          : 'Drop files, links, or create a note...'}
      </p>
    </div>
  );
};
