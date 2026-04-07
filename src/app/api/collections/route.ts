// ============================================
// /api/collections — 收藏夹 CRUD
// ============================================

import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getUserFromRequest } from "@/lib/auth";

// ---- GET: 获取所有收藏夹 ----
export async function GET(request: Request) {
  const user = getUserFromRequest(request);
  if (!user) return NextResponse.json({ error: "未登录" }, { status: 401 });

  const collections = await prisma.collection.findMany({
    where: { userId: user.userId },
    include: { _count: { select: { bookmarks: true } } },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ collections });
}

// ---- POST: 创建收藏夹 ----
export async function POST(request: Request) {
  const user = getUserFromRequest(request);
  if (!user) return NextResponse.json({ error: "未登录" }, { status: 401 });

  const { name, description, color } = await request.json();

  if (!name) {
    return NextResponse.json({ error: "收藏夹名称不能为空" }, { status: 400 });
  }

  const collection = await prisma.collection.create({
    data: {
      name,
      description,
      color: color || "#3B82F6",
      userId: user.userId,
    },
  });

  return NextResponse.json({ collection });
}
