import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";

export type Post = {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  metaTitle: string | null;
  metaDescription: string | null;
  content: string;
  status: "DRAFT" | "PUBLISHED";
  publishedAt: string | null;
  createdAt: string;
  author: { id: string; name: string };
  featuredImage: Media | null;
  ogImage: Media | null;
  category: { id: string; name: string; slug: string } | null;
  updatedAt: string;
  gallery?: { order: number; media: Media }[];
};

export type Media = {
  id: string;
  filename: string;
  storedName: string;
  alt: string | null;
  width: number | null;
  height: number | null;
  size?: number;
  createdAt?: string;
  uploadedBy?: { id: string; name: string } | null;
};

export type PostPayload = {
  title: string;
  content: string;
  excerpt?: string;
  status?: "DRAFT" | "PUBLISHED";
  featuredImageId?: string | null;
  metaTitle?: string | null;
  metaDescription?: string | null;
  ogImageId?: string | null;
};

export function usePosts(page: number, categoryId?: string) {
  return useQuery({
    queryKey: ["posts", page, categoryId],
    queryFn: async () => {
      const res = await api.get("/posts", {
        params: { page, limit: 10, categoryId: categoryId || undefined },
      });
      return res.data as {
        data: Post[];
        meta: { page: number; total: number; totalPages: number };
      };
    },
  });
}

export function usePost(id?: string) {
  return useQuery({
    queryKey: ["posts", id],
    queryFn: async () => {
      const res = await api.get(`/posts/${id}`);
      return res.data as Post;
    },
    enabled: Boolean(id),
  });
}

export function useCreatePost() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (payload: PostPayload) => {
      const res = await api.post("/posts", payload);
      return res.data as Post;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["posts"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useUpdatePost(id: string) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (payload: Partial<PostPayload>) => {
      const res = await api.patch(`/posts/${id}`, payload);
      return res.data as Post;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["posts"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useDeletePost() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => api.delete(`/posts/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["posts"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}
