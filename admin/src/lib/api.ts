import axios from "axios";

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  withCredentials: true,
});

export const TOKEN_KEY = "gr_cms_token";
export const REFRESH_KEY = "gr_cms_refresh_token";

const authApi = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  withCredentials: true,
});

let accessTokenInMemory: string | null = null;
let sedangRefresh: Promise<string> | null = null;

export function setAccessToken(token: string | null) {
  accessTokenInMemory = token;
}

export function clearLegacyAuthTokens() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(REFRESH_KEY);
}

export function refreshAccessToken() {
  sedangRefresh ??= authApi
    .post<{ accessToken: string }>("/auth/refresh")
    .then((response) => {
      setAccessToken(response.data.accessToken);
      return response.data.accessToken;
    })
    .finally(() => {
      sedangRefresh = null;
    });

  return sedangRefresh;
}

export type SessionItem = {
  id: string;
  userAgent: string | null;
  ipAddress: string | null;
  createdAt: string;
  expiresAt: string;
  revokedAt: string | null;
  isCurrent?: boolean;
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
  setAccessToken(null);
  clearLegacyAuthTokens();
  if (window.location.pathname !== "/login") {
    window.location.href = "/login";
  }
}

api.interceptors.request.use((config) => {
  if (accessTokenInMemory) {
    config.headers.Authorization = `Bearer ${accessTokenInMemory}`;
  }

  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const asal = error.config;

    const authEndpoint = /\/auth\/(login|refresh|logout)\/?$/.test(
      asal?.url ?? "",
    );
    if (
      !asal ||
      error.response?.status !== 401 ||
      asal._sudahCoba ||
      authEndpoint
    ) {
      return Promise.reject(error);
    }

    const authorization = asal.headers?.Authorization;
    const tokenYangDipakai =
      typeof authorization === "string"
        ? authorization.replace(/^Bearer\s+/i, "")
        : "";
    if (
      accessTokenInMemory &&
      tokenYangDipakai &&
      tokenYangDipakai !== accessTokenInMemory
    ) {
      asal._sudahCoba = true;
      asal.headers.Authorization = `Bearer ${accessTokenInMemory}`;
      return api(asal);
    }

    asal._sudahCoba = true;
    try {
      const tokenBaru = await refreshAccessToken();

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
