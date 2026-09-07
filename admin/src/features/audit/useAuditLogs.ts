import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

export type AuditAction =
  | "CREATE"
  | "UPDATE"
  | "DELETE"
  | "LOGIN"
  | "LOGIN_FAILED"
  | "RESTORE"
  | "EXPORT";

export type AuditLog = {
  id: string;
  action: AuditAction;
  entity: string;
  entityId: string | null;
  summary: string | null;
  ipAddress: string | null;
  createdAt: string;
  user: { id: string; name: string; email: string } | null;
};

export const LABEL_AKSI: Record<AuditAction, string> = {
  CREATE: "Membuat",
  UPDATE: "Mengubah",
  DELETE: "Menghapus",
  LOGIN: "Masuk",
  LOGIN_FAILED: "Gagal masuk",
  RESTORE: "Memulihkan",
  EXPORT: "Ekspor",
};

export const WARNA_AKSI: Record<AuditAction, string> = {
  CREATE: "bg-emerald-50 text-emerald-700",
  UPDATE: "bg-sky-50 text-sky-700",
  DELETE: "bg-red-50 text-red-700",
  LOGIN: "bg-slate-100 text-slate-600",
  LOGIN_FAILED: "bg-red-50 text-red-700",
  RESTORE: "bg-amber-50 text-amber-700",
  EXPORT: "bg-violet-50 text-violet-700",
};

export const LABEL_ENTITAS: Record<string, string> = {
  Post: "Artikel",
  Page: "Halaman",
  Product: "Produk",
  Document: "Dokumen",
  Media: "Media",
  Slider: "Banner",
  Category: "Kategori",
  User: "Pengguna",
  Auth: "Autentikasi",
};

export function useAuditLogs(params: {
  page: number;
  entity?: string;
  action?: string;
}) {
  return useQuery({
    queryKey: ["audit-logs", params],
    queryFn: async () => {
      const res = await api.get("/audit-logs", {
        params: {
          page: params.page,
          entity: params.entity || undefined,
          action: params.action || undefined,
        },
      });
      return res.data as {
        data: AuditLog[];
        meta: { page: number; total: number; totalPages: number };
      };
    },
  });
}
