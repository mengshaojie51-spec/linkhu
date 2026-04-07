// ============================================
// POST /api/auth/register — 用户注册
// ============================================
// 【Vibe Coding 教学】
// Next.js 的 API 路由：文件路径 = URL 路径
//   src/app/api/auth/register/route.ts → POST /api/auth/register
//
// 注册流程：
// 1. 前端发送 { name, email, password }
// 2. 验证输入 → 检查邮箱是否已注册 → 加密密码 → 存入数据库
// 3. 返回 JWT token

import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { hashPassword, signToken } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const { name, email, password } = await request.json();

    // ---- 输入验证 ----
    if (!name || !email || !password) {
      return NextResponse.json(
        { error: "请填写所有字段" },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: "密码至少 6 位" },
        { status: 400 }
      );
    }

    // ---- 检查邮箱是否已注册 ----
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return NextResponse.json(
        { error: "该邮箱已注册" },
        { status: 409 }
      );
    }

    // ---- 创建用户 ----
    const hashedPassword = await hashPassword(password);
    const user = await prisma.user.create({
      data: { name, email, password: hashedPassword },
    });

    // ---- 生成 token 返回 ----
    const token = signToken({ userId: user.id, email: user.email });

    return NextResponse.json({
      token,
      user: { id: user.id, name: user.name, email: user.email },
    });
  } catch {
    return NextResponse.json(
      { error: "服务器错误" },
      { status: 500 }
    );
  }
}
