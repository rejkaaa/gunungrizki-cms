import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { Media } from "@/features/posts/usePosts";

export type DocumentCategory = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  order: number;
  _count?: { documents: number };
};

export type DocumentItem = {
  id: string;
  title: string;
  categoryId: string;
  category: DocumentCategory;
  coverImageId: string | null;
  coverImage: Media | null;
  year: number;
  filename: string;
  storedName: string;
  size: number;
  downloadCount: number;
  status: "DRAFT" | "PUBLISHED";
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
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

export function useDocumentCategories() {
  return useQuery({
    queryKey: ["document-categories"],
    queryFn: async () => {
      const res = await api.get("/document-categories/admin");
      return res.data as DocumentCategory[];
    },
  });
}

export function useCreateDocumentCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { name: string; description?: string }) => {
      const res = await api.post("/document-categories", input);
      return res.data as DocumentCategory;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["document-categories"] });
    },
  });
}

export function useUpdateDocumentCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      id: string;
      name?: string;
      description?: string;
    }) => {
      const { id, ...payload } = input;
      const res = await api.patch(`/document-categories/${id}`, payload);
      return res.data as DocumentCategory;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["document-categories"] });
      qc.invalidateQueries({ queryKey: ["documents"] });
    },
  });
}

export function useDeleteDocumentCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await api.delete(`/document-categories/${id}`);
      return res.data as { message: string };
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["document-categories"] });
    },
  });
}

export function useReorderDocumentCategories() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (ids: string[]) => {
      const res = await api.patch("/document-categories/reorder", { ids });
      return res.data as DocumentCategory[];
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["document-categories"] });
      qc.invalidateQueries({ queryKey: ["documents"] });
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
      categoryId: string;
      coverImageId?: string | null;
      year: number;
      status: "DRAFT" | "PUBLISHED";
    }) => {
      const form = new FormData();
      form.append("file", input.file);
      form.append("title", input.title);
      form.append("categoryId", input.categoryId);
      if (input.coverImageId) form.append("coverImageId", input.coverImageId);
      form.append("year", String(input.year));
      form.append("status", input.status);

      const res = await api.post("/documents", form);
      return res.data as DocumentItem;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["documents"] });
      qc.invalidateQueries({ queryKey: ["document-categories"] });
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
        filename: string;
        categoryId: string;
        coverImageId: string | null;
        year: number;
        status: "DRAFT" | "PUBLISHED";
      }> & { file?: File },
    ) => {
      const { file, ...fields } = payload;
      let body: FormData | typeof fields = fields;
      if (file) {
        const form = new FormData();
        Object.entries(fields).forEach(([key, value]) => {
          if (value !== undefined) {
            form.append(key, value === null ? "" : String(value));
          }
        });
        form.append("file", file);
        body = form;
      }

      const res = await api.patch(`/documents/${id}`, body);
      return res.data as DocumentItem;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["documents"] });
      qc.invalidateQueries({ queryKey: ["document-categories"] });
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
      qc.invalidateQueries({ queryKey: ["document-categories"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}
