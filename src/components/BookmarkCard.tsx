"use client";

import { type Bookmark } from "@/lib/api";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

interface Props {
  bookmark: Bookmark;
  onDelete: (id: string) => void;
  cardClassName?: string;
  textPrimary?: string;
  textSecondary?: string;
  textMuted?: string;
  tagBg?: string;
}

export default function BookmarkCard({
  bookmark,
  onDelete,
  cardClassName = "bg-gray-900 border-gray-800 hover:border-gray-700",
  textPrimary = "text-white",
  textSecondary = "text-gray-400",
  textMuted = "text-gray-500",
  tagBg = "bg-gray-800",
}: Props) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: bookmark.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`${cardClassName} border rounded-xl p-4 transition-colors group`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          {/* 拖拽手柄 */}
          <span
            {...attributes}
            {...listeners}
            className={`${textMuted} cursor-grab active:cursor-grabbing select-none flex-shrink-0`}
            title="拖拽排序"
          >
            ⠿
          </span>
          {bookmark.favicon && (
            <img
              src={bookmark.favicon}
              alt=""
              className="w-5 h-5 rounded flex-shrink-0"
              onError={(e) => {
                (e.target as HTMLImageElement).style.display = "none";
              }}
            />
          )}
          <a
            href={bookmark.url}
            target="_blank"
            rel="noopener noreferrer"
            className={`${textPrimary} font-medium hover:text-blue-400 transition-colors truncate`}
          >
            {bookmark.title}
          </a>
        </div>
        <button
          onClick={() => onDelete(bookmark.id)}
          className="text-gray-600 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-all text-sm flex-shrink-0"
          title="删除"
        >
          删除
        </button>
      </div>

      <p className={`${textMuted} text-sm mt-1 truncate pl-8`}>{bookmark.url}</p>

      {bookmark.description && (
        <p className={`${textSecondary} text-sm mt-2 line-clamp-2 pl-8`}>
          {bookmark.description}
        </p>
      )}

      <div className="flex items-center gap-2 mt-3 flex-wrap pl-8">
        {bookmark.collection && (
          <span
            className="px-2 py-0.5 rounded text-xs font-medium"
            style={{
              backgroundColor: bookmark.collection.color + "20",
              color: bookmark.collection.color,
            }}
          >
            {bookmark.collection.name}
          </span>
        )}
        {bookmark.tags.map((tag) => (
          <span
            key={tag.id}
            className={`px-2 py-0.5 ${tagBg} ${textSecondary} rounded text-xs`}
          >
            #{tag.name}
          </span>
        ))}
      </div>
    </div>
  );
}
