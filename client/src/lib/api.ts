export type Role = "student" | "faculty" | "admin";

export type ApiUser = {
  id: string;
  email: string;
  name: string;
  role: Role;
  createdAt: string;
  lastLoginAt: string | null;
};

export type Credential = {
  code: string;
  programSlug: string;
  programTitle: string;
  issuedAt: string;
  revoked: boolean;
};

export type Notification = {
  id: string;
  kind: string;
  title: string;
  body: string;
  read: boolean;
  createdAt: string;
};

export type AdminStats = {
  users: number;
  students: number;
  faculty: number;
  admins: number;
  credentials: number;
  progressItems: number;
  activeSessions: number;
  newUsers7d: number;
};

export type AdminUser = {
  id: string;
  email: string;
  name: string;
  role: Role;
  createdAt: string;
  lastLoginAt: string | null;
  progressItems: number;
  credentials: number;
};

export type Verification = {
  valid: boolean;
  code: string;
  holder: string;
  programSlug: string;
  programTitle: string;
  issuedAt: string;
};

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = { ...(init.headers as Record<string, string>) };
  if (init.body !== undefined) headers["content-type"] = "application/json";

  const response = await fetch(path, {
    credentials: "same-origin",
    ...init,
    headers,
  });

  if (response.status === 204) return undefined as T;

  let data: unknown;
  try {
    data = await response.json();
  } catch {
    // A static host may return HTML, including a 200 SPA fallback.
    throw new ApiError(503, "API unavailable: expected JSON");
  }
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw new ApiError(503, "API unavailable: invalid response");
  }
  if (!response.ok) {
    const message = (data as { error?: unknown }).error;
    throw new ApiError(response.status, typeof message === "string" ? message : "HTTP " + response.status);
  }
  return data as T;
}

export const api = {
  me: () => request<{ user: ApiUser }>("/api/auth/me"),
  login: (email: string, password: string) =>
    request<{ user: ApiUser }>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  register: (email: string, name: string, password: string) =>
    request<{ user: ApiUser }>("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({ email, name, password }),
    }),
  logout: () => request<void>("/api/auth/logout", { method: "POST" }),

  progress: () => request<{ items: Record<string, true> }>("/api/me/progress"),
  saveProgress: (items: Record<string, boolean>) =>
    request<{ items: Record<string, true> }>("/api/me/progress", {
      method: "POST",
      body: JSON.stringify({ items }),
    }),

  credentials: () => request<{ credentials: Credential[] }>("/api/me/credentials"),
  issueCredential: (programSlug: string) =>
    request<{ credential: Credential; created: boolean }>("/api/me/credentials", {
      method: "POST",
      body: JSON.stringify({ programSlug }),
    }),
  verify: (code: string) => request<Verification>(`/api/credentials/${encodeURIComponent(code)}`),

  notifications: () =>
    request<{ notifications: Notification[]; unread: number }>("/api/me/notifications"),
  readNotification: (id: string) =>
    request<void>(`/api/me/notifications/${encodeURIComponent(id)}/read`, { method: "POST" }),
  readAllNotifications: () =>
    request<void>("/api/me/notifications/read-all", { method: "POST" }),

  exportData: () => request<Record<string, unknown>>("/api/me/export"),
  deleteAccount: (password: string) =>
    request<void>("/api/me", { method: "DELETE", body: JSON.stringify({ password }) }),

  adminStats: () => request<{ stats: AdminStats }>("/api/admin/stats"),
  adminUsers: () => request<{ users: AdminUser[] }>("/api/admin/users"),
  setRole: (id: string, role: Role) =>
    request<void>(`/api/admin/users/${encodeURIComponent(id)}/role`, {
      method: "PATCH",
      body: JSON.stringify({ role }),
    }),
};
