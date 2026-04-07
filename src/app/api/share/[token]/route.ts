// GET /api/share/:token — 获取分享内容（无需登录）

import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

type RouteContext = { params: Promise<{ token: string }> };

export async function GET(_request: Request, context: RouteContext) {
  const { token } = await context.params;

  const share = await prisma.shareLink.findUnique({
    where: { token },
    include: {
      collection: {
        include: {
          bookmarks: {
            include: { tags: { include: { tag: true } } },
            orderBy: { sortOrder: "asc" },
          },
          user: { select: { name: true } },
        },
      },
    },
  });

  if (!share) {
    return NextResponse.json({ error: "分享链接不存在或已过期" }, { status: 404 });
  }

  // 检查是否过期
  if (share.expiresAt && share.expiresAt < new Date()) {
    return NextResponse.json({ error: "分享链接已过期" }, { status: 410 });
  }

  return NextResponse.json({
    collection: {
      name: share.collection.name,
      color: share.collection.color,
      sharedBy: share.collection.user.name,
      bookmarks: share.collection.bookmarks.map((b) => ({
        id: b.id,
        title: b.title,
        url: b.url,
        description: b.description,
        favicon: b.favicon,
        tags: b.tags.map((t) => t.tag),
      })),
    },
  });
}
