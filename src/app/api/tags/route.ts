// ============================================
// /api/tags — 获取用户的所有标签
// ============================================

import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getUserFromRequest } from "@/lib/auth";

export async function GET(request: Request) {
  const user = getUserFromRequest(request);
  if (!user) return NextResponse.json({ error: "未登录" }, { status: 401 });

  const tags = await prisma.tag.findMany({
    where: { userId: user.userId },
    include: { _count: { select: { bookmarks: true } } },
    orderBy: { name: "asc" },
  });

  return NextResponse.json({ tags });
}
