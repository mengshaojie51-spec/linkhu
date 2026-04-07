"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { api, type Bookmark, type Collection, type Tag } from "@/lib/api";
import { useTheme } from "@/hooks/useTheme";
import BookmarkCard from "./BookmarkCard";
import AddBookmarkModal from "./AddBookmarkModal";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";

interface Props {
  userName: string;
  onLogout: () => void;
}

export default function Dashboard({ userName, onLogout }: Props) {
  const { theme, toggleTheme } = useTheme();
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);
  const [collections, setCollections] = useState<Collection[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [search, setSearch] = useState("");
  const [selectedTag, setSelectedTag] = useState("");
  const [selectedCollection, setSelectedCollection] = useState("");
  const [showAddModal, setShowAddModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [shareMsg, setShareMsg] = useState("");
  const importRef = useRef<HTMLInputElement>(null);

  // 主题样式
  const isDark = theme === "dark";
  const bg = isDark ? "bg-gray-950" : "bg-gray-50";
  const sidebarBg = isDark ? "bg-gray-900" : "bg-white";
  const borderColor = isDark ? "border-gray-800" : "border-gray-200";
  const textPrimary = isDark ? "text-white" : "text-gray-900";
  const textSecondary = isDark ? "text-gray-400" : "text-gray-600";
  const textMuted = isDark ? "text-gray-500" : "text-gray-400";
  const inputBg = isDark ? "bg-gray-800 border-gray-700" : "bg-gray-100 border-gray-200";
  const cardBg = isDark ? "bg-gray-900 border-gray-800 hover:border-gray-700" : "bg-white border-gray-200 hover:border-gray-300";
  const activeBg = isDark ? "bg-gray-800" : "bg-blue-50";
  const hoverBg = isDark ? "hover:bg-gray-800" : "hover:bg-gray-100";
  const tagBg = isDark ? "bg-gray-800" : "bg-gray-100";

  // 拖拽 sensors
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  // ---- 加载数据 ----
  const loadBookmarks = useCallback(async () => {
    try {
      const data = await api.bookmarks.list({
        search: search || undefined,
        tag: selectedTag || undefined,
        collectionId: selectedCollection || undefined,
      });
      setBookmarks(data.bookmarks);
    } catch (err) {
      console.error("加载书签失败:", err);
    }
  }, [search, selectedTag, selectedCollection]);

  const loadSidebarData = useCallback(async () => {
    try {
      const [colData, tagData] = await Promise.all([
        api.collections.list(),
        api.tags.list(),
      ]);
      setCollections(colData.collections);
      setTags(tagData.tags);
    } catch (err) {
      console.error("加载侧边栏数据失败:", err);
    }
  }, []);

  useEffect(() => {
    Promise.all([loadBookmarks(), loadSidebarData()]).finally(() =>
      setLoading(false)
    );
  }, [loadBookmarks, loadSidebarData]);

  // 搜索防抖
  useEffect(() => {
    const timer = setTimeout(loadBookmarks, 300);
    return () => clearTimeout(timer);
  }, [search, loadBookmarks]);

  // ---- 删除书签 ----
  const handleDelete = async (id: string) => {
    if (!confirm("确定删除这个书签？")) return;
    await api.bookmarks.delete(id);
    loadBookmarks();
    loadSidebarData();
  };

  // ---- 拖拽排序 ----
  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = bookmarks.findIndex((b) => b.id === active.id);
    const newIndex = bookmarks.findIndex((b) => b.id === over.id);
    const newOrder = arrayMove(bookmarks, oldIndex, newIndex);
    setBookmarks(newOrder);
    await api.bookmarks.reorder(newOrder.map((b) => b.id));
  };

  // ---- 导出 ----
  const handleExport = async () => {
    await api.bookmarks.export();
  };

  // ---- 导入 ----
  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const text = await file.text();
    try {
      const data = JSON.parse(text);
      const bookmarksData = data.bookmarks || data;
      if (!Array.isArray(bookmarksData)) {
        alert("文件格式错误");
        return;
      }
      const result = await api.bookmarks.import(bookmarksData);
      alert(`成功导入 ${result.imported} 个书签`);
      loadBookmarks();
      loadSidebarData();
    } catch {
      alert("导入失败，请检查文件格式");
    }
    // 重置 input
    if (importRef.current) importRef.current.value = "";
  };

  // ---- 分享收藏夹 ----
  const handleShare = async (collectionId: string) => {
    try {
      const result = await api.share.create(collectionId);
      const fullUrl = `${window.location.origin}${result.url}`;
      await navigator.clipboard.writeText(fullUrl);
      setShareMsg("分享链接已复制到剪贴板！");
      setTimeout(() => setShareMsg(""), 3000);
    } catch (err) {
      alert(err instanceof Error ? err.message : "分享失败");
    }
  };

  if (loading) {
    return (
      <div className={`min-h-screen ${bg} flex items-center justify-center`}>
        <div className={textSecondary}>加载中...</div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen ${bg} flex`}>
      {/* ===== 侧边栏 ===== */}
      <aside className={`w-64 ${sidebarBg} border-r ${borderColor} p-4 flex flex-col`}>
        {/* 用户信息 + 主题切换 */}
        <div className="flex items-center justify-between mb-6">
          <span className={`${textPrimary} font-medium`}>{userName}</span>
          <div className="flex items-center gap-2">
            <button
              onClick={toggleTheme}
              className={`${textMuted} hover:${textSecondary} text-sm`}
              title={isDark ? "切换亮色" : "切换暗色"}
            >
              {isDark ? "☀️" : "🌙"}
            </button>
            <button onClick={onLogout} className={`${textMuted} hover:${textSecondary} text-sm`}>
              退出
            </button>
          </div>
        </div>

        {/* 全部书签 */}
        <button
          onClick={() => { setSelectedCollection(""); setSelectedTag(""); }}
          className={`text-left px-3 py-2 rounded-lg mb-1 text-sm transition-colors ${
            !selectedCollection && !selectedTag
              ? `${activeBg} ${textPrimary}`
              : `${textSecondary} ${hoverBg}`
          }`}
        >
          全部书签
        </button>

        {/* 收藏夹 */}
        <div className="mt-4">
          <h3 className={`${textMuted} text-xs font-medium uppercase tracking-wider mb-2 px-3`}>
            收藏夹
          </h3>
          {collections.map((col) => (
            <div key={col.id} className="flex items-center group">
              <button
                onClick={() => { setSelectedCollection(col.id); setSelectedTag(""); }}
                className={`flex-1 text-left px-3 py-2 rounded-lg mb-1 text-sm flex items-center gap-2 transition-colors ${
                  selectedCollection === col.id
                    ? `${activeBg} ${textPrimary}`
                    : `${textSecondary} ${hoverBg}`
                }`}
              >
                <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: col.color }} />
                <span className="truncate">{col.name}</span>
                <span className={`${textMuted} ml-auto text-xs`}>{col._count?.bookmarks}</span>
              </button>
              {/* 分享按钮 */}
              <button
                onClick={() => handleShare(col.id)}
                className={`${textMuted} hover:text-blue-400 text-xs opacity-0 group-hover:opacity-100 transition-opacity px-1`}
                title="分享此收藏夹"
              >
                🔗
              </button>
            </div>
          ))}
        </div>

        {/* 标签 */}
        <div className="mt-4">
          <h3 className={`${textMuted} text-xs font-medium uppercase tracking-wider mb-2 px-3`}>
            标签
          </h3>
          <div className="flex flex-wrap gap-1.5 px-3">
            {tags.map((tag) => (
              <button
                key={tag.id}
                onClick={() => { setSelectedTag(tag.name); setSelectedCollection(""); }}
                className={`px-2 py-1 rounded text-xs transition-colors ${
                  selectedTag === tag.name
                    ? "bg-blue-600 text-white"
                    : `${tagBg} ${textSecondary} hover:${textPrimary}`
                }`}
              >
                #{tag.name}
              </button>
            ))}
          </div>
        </div>

        {/* 底部：导入导出 */}
        <div className={`mt-auto pt-4 border-t ${borderColor} flex flex-col gap-2`}>
          <button
            onClick={handleExport}
            className={`text-left px-3 py-2 rounded-lg text-sm ${textSecondary} ${hoverBg} transition-colors`}
          >
            📤 导出书签
          </button>
          <button
            onClick={() => importRef.current?.click()}
            className={`text-left px-3 py-2 rounded-lg text-sm ${textSecondary} ${hoverBg} transition-colors`}
          >
            📥 导入书签
          </button>
          <input
            ref={importRef}
            type="file"
            accept=".json"
            onChange={handleImport}
            className="hidden"
          />
        </div>
      </aside>

      {/* ===== 主内容 ===== */}
      <main className="flex-1 p-6">
        {/* 分享成功提示 */}
        {shareMsg && (
          <div className="mb-4 px-4 py-2 bg-green-600/20 text-green-400 rounded-lg text-sm">
            {shareMsg}
          </div>
        )}

        {/* 顶部栏 */}
        <div className="flex items-center gap-4 mb-6">
          <input
            type="text"
            placeholder="搜索书签..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className={`flex-1 px-4 py-2.5 ${inputBg} border rounded-lg ${textPrimary} placeholder-gray-500 focus:outline-none focus:border-blue-500`}
          />
          <button
            onClick={() => setShowAddModal(true)}
            className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors whitespace-nowrap"
          >
            + 添加书签
          </button>
        </div>

        {/* 书签列表（支持拖拽排序） */}
        {bookmarks.length === 0 ? (
          <div className={`text-center ${textMuted} mt-20`}>
            <p className="text-lg">还没有书签</p>
            <p className="text-sm mt-1">点击 &quot;+ 添加书签&quot; 开始收藏</p>
          </div>
        ) : (
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={bookmarks.map((b) => b.id)}
              strategy={verticalListSortingStrategy}
            >
              <div className="grid gap-3">
                {bookmarks.map((bookmark) => (
                  <BookmarkCard
                    key={bookmark.id}
                    bookmark={bookmark}
                    onDelete={handleDelete}
                    cardClassName={cardBg}
                    textPrimary={textPrimary}
                    textSecondary={textSecondary}
                    textMuted={textMuted}
                    tagBg={tagBg}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        )}
      </main>

      {/* 添加书签弹窗 */}
      {showAddModal && (
        <AddBookmarkModal
          collections={collections}
          onClose={() => setShowAddModal(false)}
          onSuccess={() => { loadBookmarks(); loadSidebarData(); }}
        />
      )}
    </div>
  );
}
