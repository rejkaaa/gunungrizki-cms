import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { Media } from "@/features/posts/usePosts";

export type PageSummary = {
  id: string;
  title: string;
  slug: string;
  status: "DRAFT" | "PUBLISHED";
  order: number;
  parentId: string | null;
  updatedAt: string;
  children?: PageSummary[];
};

export type PageDetail = PageSummary & {
  content: string;
  metaTitle: string | null;
  metaDescription: string | null;
  featuredImage: Media | null;
};

export type PagePayload = {
  title: string;
  content: string;
  slug?: string;
  status?: "DRAFT" | "PUBLISHED";
  order?: number;
  parentId?: string | null;
  featuredImageId?: string | null;
  metaTitle?: string;
  metaDescription?: string;
};

export function usePages() {
  return useQuery({
    queryKey: ["pages"],
    queryFn: async () => {
      const res = await api.get("/pages");
      return res.data as PageSummary[];
    },
  });
}

export function usePage(id?: string) {
  return useQuery({
    queryKey: ["pages", id],
    queryFn: async () => {
      const res = await api.get(`/pages/${id}`);
      return res.data as PageDetail;
    },
    enabled: Boolean(id),
  });
}

export function useCreatePage() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (payload: PagePayload) => {
      const res = await api.post("/pages", payload);
      return res.data as PageDetail;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["posts"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useUpdatePage(id: string) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (payload: Partial<PagePayload>) => {
      const res = await api.patch(`/pages/${id}`, payload);
      return res.data as PageDetail;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["posts"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useDeletePage() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => api.delete(`/pages/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["posts"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}
