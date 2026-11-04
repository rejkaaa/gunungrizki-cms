import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";

export type DocumentCategory =
  | "LAPORAN_TAHUNAN"
  | "LAPORAN_KEUANGAN"
  | "GCG"
  | "KEBERLANJUTAN"
  | "PIAGAM_AUDIT"
  | "LAINNYA";

export type DocumentItem = {
  id: string;
  title: string;
  category: DocumentCategory;
  year: number;
  filename: string;
  storedName: string;
  size: number;
  downloadCount: number;
  status: "DRAFT" | "PUBLISHED";
  createdAt: string;
};

export const LABEL_KATEGORI: Record<DocumentCategory, string> = {
  LAPORAN_TAHUNAN: "Laporan Tahunan",
  LAPORAN_KEUANGAN: "Laporan Keuangan",
  GCG: "Tata Kelola Perusahaan",
  KEBERLANJUTAN: "Laporan Keberlanjutan",
  PIAGAM_AUDIT: "Piagam Audit Internal",
  LAINNYA: "Lainnya",
};

export function formatUkuran(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function useDocuments() {
  return useQuery({
    queryKey: ["documents"],
    queryFn: async () => {
      const res = await api.get("/documents");
      return res.data as DocumentItem[];
    },
  });
}

export function useDocumentDownloadStats(id: string, enabled = true) {
  return useQuery({
    queryKey: ["document-download-stats", id],
    queryFn: async () => {
      const res = await api.get<{ month: string; count: number }[]>(
        `/documents/${id}/download-stats`,
      );
      return res.data;
    },
    enabled: Boolean(id) && enabled,
  });
}

export function useCreateDocument() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (input: {
      file: File;
      title: string;
      category: DocumentCategory;
      year: number;
      status: "DRAFT" | "PUBLISHED";
    }) => {
      const form = new FormData();
      form.append("file", input.file);
      form.append("title", input.title);
      form.append("category", input.category);
      form.append("year", String(input.year));
      form.append("status", input.status);

      const res = await api.post("/documents", form);
      return res.data as DocumentItem;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["documents"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useUpdateDocument(id: string) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (
      payload: Partial<{
        title: string;
        category: DocumentCategory;
        year: number;
        status: "DRAFT" | "PUBLISHED";
      }>,
    ) => {
      const res = await api.patch(`/documents/${id}`, payload);
      return res.data as DocumentItem;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["documents"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useDeleteDocument() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => api.delete(`/documents/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["documents"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}
