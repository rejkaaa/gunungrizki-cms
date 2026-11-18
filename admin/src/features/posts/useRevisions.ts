import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { Post } from "./usePosts";

export type RevisionSummary = {
  id: string;
  title: string;
  createdAt: string;
  editedBy: { id: string; name: string } | null;
};

export type RevisionDetail = RevisionSummary & {
  slug: string;
  excerpt: string | null;
  content: string;
  snapshot?: Record<string, unknown> | null;
};

export function useRevisions(postId?: string) {
  return useQuery({
    queryKey: ["revisions", postId],
    queryFn: async () => {
      const res = await api.get(`/posts/${postId}/revisions`);
      return res.data as RevisionSummary[];
    },
    enabled: Boolean(postId),
  });
}

export function useRevision(revisionId?: string) {
  return useQuery({
    queryKey: ["revision", revisionId],
    queryFn: async () => {
      const res = await api.get(`/revisions/${revisionId}`);
      return res.data as RevisionDetail;
    },
    enabled: Boolean(revisionId),
  });
}

export function useRestoreRevision(postId: string) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (revisionId: string) =>
      (await api.post(`/revisions/${revisionId}/restore`)).data as Post,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["posts", postId] });
      qc.invalidateQueries({ queryKey: ["revisions", postId] });
    },
  });
}
