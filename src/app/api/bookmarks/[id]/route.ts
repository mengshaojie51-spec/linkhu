// ============================================
// /api/bookmarks/:id — 单个书签操作
// ============================================
// 【Vibe Coding 教学】
// [id] 是 Next.js 的动态路由：
//   /api/bookmarks/abc123 → params.id = "abc123"
// 这样一个文件就能处理任意书签的 GET/PUT/DELETE

import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getUserFromRequest } from "@/lib/auth";

type RouteContext = { params: Promise<{ id: string }> };

// ---- GET: 获取单个书签 ----
export async function GET(request: Request, context: RouteContext) {
  const user = getUserFromRequest(request);
  if (!user) return NextResponse.json({ error: "未登录" }, { status: 401 });

  const { id } = await context.params;

  const bookmark = await prisma.bookmark.findFirst({
    where: { id, userId: user.userId },
    include: {
      tags: { include: { tag: true } },
      collection: { select: { id: true, name: true, color: true } },
    },
  });

  if (!bookmark) {
    return NextResponse.json({ error: "书签不存在" }, { status: 404 });
  }

  return NextResponse.json({
    bookmark: { ...bookmark, tags: bookmark.tags.map((t) => t.tag) },
  });
}

// ---- PUT: 更新书签 ----
export async function PUT(request: Request, context: RouteContext) {
  const user = getUserFromRequest(request);
  if (!user) return NextResponse.json({ error: "未登录" }, { status: 401 });

  const { id } = await context.params;
  const { title, url, description, collectionId, tags } = await request.json();

  // 确认书签属于当前用户
  const existing = await prisma.bookmark.findFirst({
    where: { id, userId: user.userId },
  });
  if (!existing) {
    return NextResponse.json({ error: "书签不存在" }, { status: 404 });
  }

  // 更新书签
  const bookmark = await prisma.bookmark.update({
    where: { id },
    data: {
      ...(title && { title }),
      ...(url && { url }),
      ...(description !== undefined && { description }),
      ...(collectionId !== undefined && { collectionId: collectionId || null }),
      // 如果传了 tags，先删除旧关联再创建新关联
      ...(tags && {
        tags: {
          deleteMany: {},
          create: await Promise.all(
            (tags as string[]).map(async (tagName: string) => {
              const tag = await prisma.tag.upsert({
                where: { name_userId: { name: tagName, userId: user.userId } },
                create: { name: tagName, userId: user.userId },
                update: {},
              });
              return { tagId: tag.id };
            })
          ),
        },
      }),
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

// ---- DELETE: 删除书签 ----
export async function DELETE(request: Request, context: RouteContext) {
  const user = getUserFromRequest(request);
  if (!user) return NextResponse.json({ error: "未登录" }, { status: 401 });

  const { id } = await context.params;

  const existing = await prisma.bookmark.findFirst({
    where: { id, userId: user.userId },
  });
  if (!existing) {
    return NextResponse.json({ error: "书签不存在" }, { status: 404 });
  }

  await prisma.bookmark.delete({ where: { id } });

  return NextResponse.json({ success: true });
}
