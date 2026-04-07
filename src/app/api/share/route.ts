// POST /api/share — 创建分享链接

import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getUserFromRequest } from "@/lib/auth";
import { randomBytes } from "crypto";

export async function POST(request: Request) {
  const user = getUserFromRequest(request);
  if (!user) return NextResponse.json({ error: "未登录" }, { status: 401 });

  const { collectionId } = await request.json();

  if (!collectionId) {
    return NextResponse.json({ error: "请选择要分享的收藏夹" }, { status: 400 });
  }

  // 确认收藏夹属于当前用户
  const collection = await prisma.collection.findFirst({
    where: { id: collectionId, userId: user.userId },
  });
  if (!collection) {
    return NextResponse.json({ error: "收藏夹不存在" }, { status: 404 });
  }

  // 生成分享 token
  const token = randomBytes(16).toString("hex");

  const share = await prisma.shareLink.create({
    data: {
      token,
      collectionId,
    },
  });

  return NextResponse.json({ share, url: `/share/${token}` });
}
