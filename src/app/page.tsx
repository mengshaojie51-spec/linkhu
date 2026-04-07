// ============================================
// 应用入口页面
// ============================================
// 【Vibe Coding 教学】
// 这是整个应用的"入口"。逻辑很简单：
//   已登录 → 显示 Dashboard（书签管理页面）
//   未登录 → 显示 AuthForm（登录/注册页面）

"use client";

import { useAuth } from "@/hooks/useAuth";
import AuthForm from "@/components/AuthForm";
import Dashboard from "@/components/Dashboard";

export default function Home() {
  const { user, loading, login, register, logout } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center">
        <div className="text-gray-400 text-lg">LinkHub 加载中...</div>
      </div>
    );
  }

  if (!user) {
    return <AuthForm onLogin={login} onRegister={register} />;
  }

  return <Dashboard userName={user.name} onLogout={logout} />;
}
