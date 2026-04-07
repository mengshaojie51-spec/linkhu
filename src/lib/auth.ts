// ============================================
// 认证工具函数
// ============================================
// 【Vibe Coding 教学】
// 这个文件处理三件事：
// 1. hashPassword  → 把明文密码加密（数据库里不能存明文！）
// 2. verifyPassword → 验证登录时输入的密码对不对
// 3. signToken / verifyToken → 生成和验证 JWT（用户登录凭证）
//
// JWT 是什么？
// 就像一张"通行证"。用户登录成功后，服务器发一张通行证（token），
// 之后每次请求都带着这张通行证，服务器验证通行证就知道你是谁。

import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET || "linkhub-dev-secret-change-in-production";

// 加密密码（注册时用）
export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

// 验证密码（登录时用）
export async function verifyPassword(password: string, hashedPassword: string): Promise<boolean> {
  return bcrypt.compare(password, hashedPassword);
}

// 用户信息载荷
interface TokenPayload {
  userId: string;
  email: string;
}

// 生成 JWT token（登录成功后发给前端）
export function signToken(payload: TokenPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: "7d" });
}

// 验证 JWT token（每次请求时检查身份）
export function verifyToken(token: string): TokenPayload | null {
  try {
    return jwt.verify(token, JWT_SECRET) as TokenPayload;
  } catch {
    return null;
  }
}

// 从请求头中提取当前登录用户
export function getUserFromRequest(request: Request): TokenPayload | null {
  const authHeader = request.headers.get("authorization");
  if (!authHeader?.startsWith("Bearer ")) return null;
  return verifyToken(authHeader.slice(7));
}
