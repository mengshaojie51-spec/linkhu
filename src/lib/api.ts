// ============================================
// 前端 API 请求工具
// ============================================
// 【Vibe Coding 教学】
// 前端和后端是通过 HTTP 请求通信的。
// 这个文件封装了所有请求逻辑，让组件里调用更简洁：
//   const bookmarks = await api.bookmarks.list()
//   await api.auth.login({ email, password })

const BASE_URL = "/api";

async function fetchAPI<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getToken();
  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "请求失败");
  return data;
}

// ---- 认证相关 ----
export const api = {
  auth: {
    register: (body: { name: string; email: string; password: string }) =>
      fetchAPI<{ token: string; user: { id: string; name: string; email: string } }>(
        "/auth/register",
        { method: "POST", body: JSON.stringify(body) }
      ),
    login: (body: { email: string; password: string }) =>
      fetchAPI<{ token: string; user: { id: string; name: string; email: string } }>(
        "/auth/login",
        { method: "POST", body: JSON.stringify(body) }
      ),
    me: () =>
      fetchAPI<{ user: { id: string; name: string; email: string } }>("/auth/me"),
  },

  // ---- 书签相关 ----
  bookmarks: {
    list: (params?: { search?: string; tag?: string; collectionId?: string; page?: number }) => {
      const query = new URLSearchParams();
      if (params?.search) query.set("search", params.search);
      if (params?.tag) query.set("tag", params.tag);
      if (params?.collectionId) query.set("collectionId", params.collectionId);
      if (params?.page) query.set("page", String(params.page));
      return fetchAPI<{ bookmarks: Bookmark[]; pagination: Pagination }>(
        `/bookmarks?${query}`
      );
    },
    create: (body: { title: string; url: string; description?: string; collectionId?: string; tags?: string[] }) =>
      fetchAPI<{ bookmark: Bookmark }>("/bookmarks", {
        method: "POST",
        body: JSON.stringify(body),
      }),
    update: (id: string, body: Record<string, unknown>) =>
      fetchAPI<{ bookmark: Bookmark }>(`/bookmarks/${id}`, {
        method: "PUT",
        body: JSON.stringify(body),
      }),
    delete: (id: string) =>
      fetchAPI<{ success: boolean }>(`/bookmarks/${id}`, { method: "DELETE" }),
    reorder: (orderedIds: string[]) =>
      fetchAPI<{ success: boolean }>("/bookmarks/reorder", {
        method: "PUT",
        body: JSON.stringify({ orderedIds }),
      }),
    export: async () => {
      const token = getToken();
      const res = await fetch(`${BASE_URL}/bookmarks/export`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `linkhub-export-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
    },
    import: (bookmarks: { title: string; url: string; description?: string; tags?: string[]; collection?: string }[]) =>
      fetchAPI<{ success: boolean; imported: number }>("/bookmarks/import", {
        method: "POST",
        body: JSON.stringify({ bookmarks }),
      }),
  },

  // ---- 收藏夹相关 ----
  collections: {
    list: () => fetchAPI<{ collections: Collection[] }>("/collections"),
    create: (body: { name: string; description?: string; color?: string }) =>
      fetchAPI<{ collection: Collection }>("/collections", {
        method: "POST",
        body: JSON.stringify(body),
      }),
  },

  // ---- 标签相关 ----
  tags: {
    list: () => fetchAPI<{ tags: Tag[] }>("/tags"),
  },

  // ---- 分享相关 ----
  share: {
    create: (collectionId: string) =>
      fetchAPI<{ share: { id: string; token: string }; url: string }>("/share", {
        method: "POST",
        body: JSON.stringify({ collectionId }),
      }),
    get: (token: string) =>
      fetchAPI<{ collection: SharedCollection }>(`/share/${token}`),
  },
};

function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("token");
}

// ---- 类型定义 ----
export interface Bookmark {
  id: string;
  title: string;
  url: string;
  description: string | null;
  favicon: string | null;
  createdAt: string;
  tags: Tag[];
  collection: { id: string; name: string; color: string } | null;
}

export interface Tag {
  id: string;
  name: string;
  _count?: { bookmarks: number };
}

export interface Collection {
  id: string;
  name: string;
  description: string | null;
  color: string;
  _count?: { bookmarks: number };
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface SharedCollection {
  name: string;
  color: string;
  sharedBy: string;
  bookmarks: {
    id: string;
    title: string;
    url: string;
    description: string | null;
    favicon: string | null;
    tags: Tag[];
  }[];
}
