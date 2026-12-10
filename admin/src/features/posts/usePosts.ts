import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";

export type PostListSort = "UPDATED_DESC" | "PUBLISHED_DESC" | "PUBLISHED_ASC";

export type Post = {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  metaTitle: string | null;
  metaDescription: string | null;
  content: string;
  categoryIds?: string[];
  categoryId?: string | null;
  featuredImageId: string | null;
  featuredImageFocalX: number;
  featuredImageFocalY: number;
  ogImageId: string | null;
  noindex?: boolean;
  status: "DRAFT" | "PUBLISHED";
  publishedAt: string | null;
  createdAt: string;
  author: { id: string; name: string };
  featuredImage: Media | null;
  ogImage: Media | null;
  categories?: { id: string; name: string; slug: string }[];
  category?: { id: string; name: string; slug: string } | null;
  updatedAt: string;
  gallery?: { order: number; media: Media }[];
  workingDraft?: PostWorkingDraft | null;
};

export type PostWorkingDraft = {
  title: string;
  slug: string;
  excerpt: string | null;
  metaTitle: string | null;
  metaDescription: string | null;
  content: string;
  categoryIds?: string[];
  categoryId?: string | null;
  featuredImageId: string | null;
  featuredImageFocalX: number;
  featuredImageFocalY: number;
  ogImageId: string | null;
  noindex?: boolean;
  status?: "DRAFT" | "PUBLISHED";
  publishedAt?: string | null;
  scheduledAt: string | null;
  updatedAt: string;
  updatedBy: { id: string; name: string } | null;
  featuredImage: Media | null;
  ogImage: Media | null;
  categories?: { id: string; name: string; slug: string }[];
  category?: { id: string; name: string; slug: string } | null;
  gallery: { order: number; media: Media }[];
};

export type Media = {
  id: string;
  filename: string;
  storedName: string;
  alt: string | null;
  title?: string | null;
  caption?: string | null;
  credit?: string | null;
  tags?: string[];
  mimeType?: string;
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

export function usePosts(
  page: number,
  categoryId?: string,
  search = "",
  view = "ALL",
  enabled = true,
  year?: number,
  sort: PostListSort = "UPDATED_DESC",
) {
  return useQuery({
    queryKey: ["posts", "admin", page, categoryId, search, view, year, sort],
    queryFn: async () => {
      const res = await api.get("/posts/admin", {
        params: {
          page,
          limit: 20,
          categoryId: categoryId || undefined,
          q: search || undefined,
          view,
          year: year || undefined,
          sort,
        },
      });
      return res.data as {
        data: Post[];
        meta: {
          page: number;
          total: number;
          totalPages: number;
          years: number[];
          counts: { all: number; published: number; draft: number; scheduled: number };
        };
      };
    },
    enabled,
  });
}

export function useTrashPosts(page: number, categoryId?: string, search = "", enabled = true) {
  return useQuery({
    queryKey: ["posts", "trash", page, categoryId, search],
    queryFn: async () => {
      const res = await api.get("/posts/trash", {
        params: { page, limit: 20, categoryId: categoryId || undefined, q: search || undefined },
      });
      return res.data as {
        data: Post[];
        meta: { page: number; total: number; totalPages: number };
      };
    },
    enabled,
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

export function useCreateWorkingDraft() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const res = await api.post("/posts/working-drafts");
      return res.data as Post;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["posts", "admin"] }),
  });
}

export type WorkingDraftPayload = {
  title: string;
  slug: string;
  content: string;
  excerpt: string | null;
  metaTitle: string | null;
  metaDescription: string | null;
  categoryIds: string[];
  featuredImageId: string | null;
  featuredImageFocalX: number;
  featuredImageFocalY: number;
  ogImageId: string | null;
  noindex?: boolean;
  galleryIds: string[];
};

export function useSavePostDraft(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: WorkingDraftPayload) => {
      const res = await api.put(`/posts/${id}/draft`, payload);
      return res.data as Post;
    },
    onSuccess: (post) => {
      qc.setQueryData(["posts", id], post);
      qc.invalidateQueries({ queryKey: ["posts", "admin"] });
    },
  });
}

export function useSavePostCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { id: string; categoryIds: string[] }) => {
      const res = await api.put(`/posts/${input.id}/draft`, {
        categoryIds: input.categoryIds,
      });
      return res.data as Post;
    },
    onSuccess: async (post) => {
      qc.setQueryData(["posts", post.id], post);
      await qc.invalidateQueries({ queryKey: ["posts", "admin"] });
    },
  });
}

export function usePublishPost(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => (await api.post(`/posts/${id}/publish`)).data as Post,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["posts"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useSchedulePost(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (scheduledAt: string) =>
      (await api.post(`/posts/${id}/schedule`, { scheduledAt })).data as Post,
    onSuccess: (post) => {
      qc.setQueryData(["posts", id], post);
      qc.invalidateQueries({ queryKey: ["posts", "admin"] });
    },
  });
}

export function useCancelPostSchedule(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => (await api.delete(`/posts/${id}/schedule`)).data as Post,
    onSuccess: (post) => {
      qc.setQueryData(["posts", id], post);
      qc.invalidateQueries({ queryKey: ["posts", "admin"] });
    },
  });
}

export function useBulkPostAction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { ids: string[]; action: "PUBLISH" | "TRASH" | "RESTORE" }) =>
      (await api.post("/posts/bulk", input)).data as { updated: number },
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
