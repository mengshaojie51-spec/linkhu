// POST /api/bookmarks/import — 导入书签 JSON

import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getUserFromRequest } from "@/lib/auth";

interface ImportBookmark {
  title: string;
  url: string;
  description?: string | null;
  tags?: string[];
  collection?: string | null;
}

export async function POST(request: Request) {
  const user = getUserFromRequest(request);
  if (!user) return NextResponse.json({ error: "未登录" }, { status: 401 });

  const { bookmarks } = await request.json() as { bookmarks: ImportBookmark[] };

  if (!Array.isArray(bookmarks)) {
    return NextResponse.json({ error: "数据格式错误" }, { status: 400 });
  }

  let imported = 0;

  for (const item of bookmarks) {
    if (!item.title || !item.url) continue;

    // 处理收藏夹
    let collectionId: string | null = null;
    if (item.collection) {
      const col = await prisma.collection.upsert({
        where: {
          // 用 findFirst 因为没有 name+userId 的唯一约束
          id: (await prisma.collection.findFirst({
            where: { name: item.collection, userId: user.userId },
          }))?.id || "new",
        },
        create: { name: item.collection, userId: user.userId },
        update: {},
      }).catch(async () => {
        return prisma.collection.create({
          data: { name: item.collection!, userId: user.userId },
        });
      });
      collectionId = col.id;
    }

    // 创建书签
    const bookmark = await prisma.bookmark.create({
      data: {
        title: item.title,
        url: item.url,
        description: item.description || null,
        favicon: `https://www.google.com/s2/favicons?domain=${new URL(item.url).hostname}&sz=32`,
        userId: user.userId,
        collectionId,
      },
    });

    // 处理标签
    if (item.tags?.length) {
      for (const tagName of item.tags) {
        const tag = await prisma.tag.upsert({
          where: { name_userId: { name: tagName, userId: user.userId } },
          create: { name: tagName, userId: user.userId },
          update: {},
        });
        await prisma.tagOnBookmark.create({
          data: { bookmarkId: bookmark.id, tagId: tag.id },
        }).catch(() => {}); // 忽略重复
      }
    }

    imported++;
  }

  return NextResponse.json({ success: true, imported });
}
