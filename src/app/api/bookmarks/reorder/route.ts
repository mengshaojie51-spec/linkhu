// PUT /api/bookmarks/reorder — 更新书签排序

import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getUserFromRequest } from "@/lib/auth";

export async function PUT(request: Request) {
  const user = getUserFromRequest(request);
  if (!user) return NextResponse.json({ error: "未登录" }, { status: 401 });

  const { orderedIds } = await request.json() as { orderedIds: string[] };

  if (!Array.isArray(orderedIds)) {
    return NextResponse.json({ error: "参数错误" }, { status: 400 });
  }

  // 批量更新排序
  await Promise.all(
    orderedIds.map((id, index) =>
      prisma.bookmark.updateMany({
        where: { id, userId: user.userId },
        data: { sortOrder: index },
      })
    )
  );

  return NextResponse.json({ success: true });
}
