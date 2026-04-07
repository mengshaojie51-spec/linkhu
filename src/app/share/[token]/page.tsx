// 分享页面 — 任何人都可以通过链接查看
"use client";

import { useState, useEffect, use } from "react";
import { api, type SharedCollection } from "@/lib/api";

export default function SharePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const [data, setData] = useState<SharedCollection | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api.share
      .get(token)
      .then((res) => setData(res.collection))
      .catch((err) => setError(err.message));
  }, [token]);

  if (error) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-400 text-lg">{error}</p>
          <a href="/" className="text-blue-400 mt-4 inline-block hover:underline">
            返回首页
          </a>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center">
        <div className="text-gray-400">加载中...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-950 p-8">
      <div className="max-w-3xl mx-auto">
        {/* 头部 */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <span
              className="w-3 h-3 rounded-full"
              style={{ backgroundColor: data.color }}
            />
            <h1 className="text-2xl font-bold text-white">{data.name}</h1>
          </div>
          <p className="text-gray-400 text-sm">
            由 {data.sharedBy} 分享 · {data.bookmarks.length} 个书签
          </p>
        </div>

        {/* 书签列表 */}
        <div className="grid gap-3">
          {data.bookmarks.map((b) => (
            <div
              key={b.id}
              className="bg-gray-900 border border-gray-800 rounded-xl p-4 hover:border-gray-700 transition-colors"
            >
              <div className="flex items-center gap-3">
                {b.favicon && (
                  <img src={b.favicon} alt="" className="w-5 h-5 rounded" />
                )}
                <a
                  href={b.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-white font-medium hover:text-blue-400 transition-colors"
                >
                  {b.title}
                </a>
              </div>
              <p className="text-gray-500 text-sm mt-1 truncate">{b.url}</p>
              {b.description && (
                <p className="text-gray-400 text-sm mt-2">{b.description}</p>
              )}
              {b.tags.length > 0 && (
                <div className="flex gap-2 mt-3">
                  {b.tags.map((tag) => (
                    <span key={tag.id} className="px-2 py-0.5 bg-gray-800 text-gray-400 rounded text-xs">
                      #{tag.name}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* 底部 */}
        <div className="text-center mt-12">
          <p className="text-gray-600 text-sm">
            Powered by <a href="/" className="text-blue-400 hover:underline">LinkHub</a>
          </p>
        </div>
      </div>
    </div>
  );
}
