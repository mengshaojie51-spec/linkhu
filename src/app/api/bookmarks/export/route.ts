// GET /api/bookmarks/export — 导出所有书签为 JSON

import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getUserFromRequest } from "@/lib/auth";

export async function GET(request: Request) {
  const user = getUserFromRequest(request);
  if (!user) return NextResponse.json({ error: "未登录" }, { status: 401 });

  const bookmarks = await prisma.bookmark.findMany({
    where: { userId: user.userId },
    include: {
      tags: { include: { tag: true } },
      collection: { select: { name: true, color: true } },
    },
    orderBy: { sortOrder: "asc" },
  });

  const exportData = {
    version: 1,
    exportedAt: new Date().toISOString(),
    bookmarks: bookmarks.map((b) => ({
      title: b.title,
      url: b.url,
      description: b.description,
      tags: b.tags.map((t) => t.tag.name),
      collection: b.collection?.name || null,
      createdAt: b.createdAt.toISOString(),
    })),
  };

  return new NextResponse(JSON.stringify(exportData, null, 2), {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="linkhub-export-${new Date().toISOString().slice(0, 10)}.json"`,
    },
  });
}
