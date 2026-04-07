// ============================================
// /api/bookmarks — 书签列表 & 创建
// ============================================
// 【Vibe Coding 教学】
// RESTful API 设计规范：
//   GET  /api/bookmarks         → 获取书签列表（支持搜索、标签筛选、分页）
//   POST /api/bookmarks         → 创建新书签
//   GET  /api/bookmarks/:id     → 获取单个书签（在 [id]/route.ts）
//   PUT  /api/bookmarks/:id     → 更新书签
//   DELETE /api/bookmarks/:id   → 删除书签
//
// 这种"同一个资源，不同 HTTP 方法"的设计就是 REST 风格。

import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getUserFromRequest } from "@/lib/auth";

// ---- GET: 获取书签列表 ----
export async function GET(request: Request) {
  const user = getUserFromRequest(request);
  if (!user) {
    return NextResponse.json({ error: "未登录" }, { status: 401 });
  }

  // 从 URL 查询参数中获取搜索/筛选条件
  const { searchParams } = new URL(request.url);
  const search = searchParams.get("search") || "";
  const tag = searchParams.get("tag") || "";
  const collectionId = searchParams.get("collectionId") || "";
  const page = parseInt(searchParams.get("page") || "1");
  const limit = parseInt(searchParams.get("limit") || "20");

  // 构建查询条件
  const where: Record<string, unknown> = { userId: user.userId };

  if (search) {
    where.OR = [
      { title: { contains: search } },
      { url: { contains: search } },
      { description: { contains: search } },
    ];
  }

  if (tag) {
    where.tags = { some: { tag: { name: tag } } };
  }

  if (collectionId) {
    where.collectionId = collectionId;
  }

  // 查询数据库
  const [bookmarks, total] = await Promise.all([
    prisma.bookmark.findMany({
      where,
      include: {
        tags: { include: { tag: true } },
        collection: { select: { id: true, name: true, color: true } },
      },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.bookmark.count({ where }),
  ]);

  // 整理返回数据格式
  const data = bookmarks.map((b) => ({
    ...b,
    tags: b.tags.map((t) => t.tag),
  }));

  return NextResponse.json({
    bookmarks: data,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  });
}

// ---- POST: 创建新书签 ----
export async function POST(request: Request) {
  const user = getUserFromRequest(request);
  if (!user) {
    return NextResponse.json({ error: "未登录" }, { status: 401 });
  }

  const { title, url, description, collectionId, tags } = await request.json();

  if (!title || !url) {
    return NextResponse.json({ error: "标题和链接不能为空" }, { status: 400 });
  }

  // 创建书签，同时处理标签关联
  const bookmark = await prisma.bookmark.create({
    data: {
      title,
      url,
      description,
      favicon: `https://www.google.com/s2/favicons?domain=${new URL(url).hostname}&sz=32`,
      userId: user.userId,
      collectionId: collectionId || null,
      tags: tags?.length
        ? {
            create: await Promise.all(
              (tags as string[]).map(async (tagName: string) => {
                // 如果标签不存在则创建
                const tag = await prisma.tag.upsert({
                  where: { name_userId: { name: tagName, userId: user.userId } },
                  create: { name: tagName, userId: user.userId },
                  update: {},
                });
                return { tagId: tag.id };
              })
            ),
          }
        : undefined,
    },
    include: {
      tags: { include: { tag: true } },
      collection: { select: { id: true, name: true, color: true } },
    },
  });

  return NextResponse.json({
    bookmark: { ...bookmark, tags: bookmark.tags.map((t) => t.tag) },
  });
}
