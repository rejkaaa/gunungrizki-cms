import axios from "axios";

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
});

export const TOKEN_KEY = "gr_cms_token";
export const REFRESH_KEY = "gr_cms_refresh_token";

export type SessionItem = {
  id: string;
  userAgent: string | null;
  ipAddress: string | null;
  createdAt: string;
  expiresAt: string;
  revokedAt: string | null;
};

export function getSessions() {
  return api.get<SessionItem[]>("/auth/sessions");
}

export function revokeSession(sessionId: string) {
  return api.delete(`/auth/sessions/${sessionId}`);
}

export type TrashItem = {
  id: string;
  title?: string;
  name?: string;
  filename?: string;
  year?: number;
  deletedAt: string;
  deletedById: string | null;
};

export function getTrashPosts() {
  return api.get<TrashItem[]>("/posts/trash");
}

export function getTrashPages() {
  return api.get<TrashItem[]>("/pages/trash");
}

export function getTrashProducts() {
  return api.get<TrashItem[]>("/products/trash");
}

export function getTrashDocuments() {
  return api.get<TrashItem[]>("/documents/trash");
}

export function restoreTrashItem(jenis: TrashTab, id: string) {
  return api.post(`/${jenis}/${id}/restore`);
}

export function permanentlyDeleteTrashItem(jenis: TrashTab, id: string) {
  return api.delete(`/${jenis}/${id}/permanent`);
}

export type TrashTab = "posts" | "pages" | "products" | "documents";

export function exportAuditLogs(dari: string, sampai: string) {
  return api.get<Blob>("/audit-logs/export", {
    params: { dari, sampai },
    responseType: "blob",
  });
}

function keLogin() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(REFRESH_KEY);
  window.location.href = "/login";
}

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

let sedangRefresh: Promise<string> | null = null;

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const asal = error.config;

    if (error.response?.status !== 401 || asal._sudahCoba) {
      return Promise.reject(error);
    }

    asal._sudahCoba = true;

    const refreshToken = localStorage.getItem(REFRESH_KEY);

    if (!refreshToken) {
      keLogin();
      return Promise.reject(error);
    }
    try {
      //jika beberapa request gagal bersamaan, cukup 1 refresh
      sedangRefresh =
        sedangRefresh ??
        axios
          .post(`${import.meta.env.VITE_API_URL}/auth/refresh`, {
            refreshToken,
          })
          .then((res) => {
            localStorage.setItem(TOKEN_KEY, res.data.accessToken);
            localStorage.setItem(REFRESH_KEY, res.data.refreshToken);
            return res.data.accessToken as string;
          })
          .finally(() => {
            sedangRefresh = null;
          });

      const tokenBaru = await sedangRefresh;

      asal.headers.Authorization = `Bearer ${tokenBaru}`;
      return api(asal);
    } catch {
      keLogin();
      return Promise.reject(error);
    }
  },
);

export function getApiErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const message = error.response?.data?.message;

    if (Array.isArray(message)) return message.join(", ");
    if (typeof message === "string") return message;

    if (!error.response) return "Tidak dapat terhubung ke server";
  }

  return "Terjadi kesalahan yang tidak terduga";
}
