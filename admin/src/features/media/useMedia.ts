import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { Media } from "@/features/posts/usePosts";

export const MEDIA_BASE = import.meta.env.VITE_API_URL.replace("/api", "");

export function mediaUrl(media: Media, size?: "thumb" | "medium" | "large") {
  const suffix = size ? `-${size}` : "";
  return `${MEDIA_BASE}/uploads/${media.storedName}${suffix}.webp`;
}

export function useMediaList(page: number, search: string) {
  return useQuery({
    queryKey: ["media", page, search],
    queryFn: async () => {
      const res = await api.get("/media", {
        params: { page, limit: 24, search: search || undefined },
      });
      return res.data as {
        data: Media[];
        meta: { page: number; totalPages: number };
      };
    },
  });
}

export function useUploadMedia() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (file: File) => {
      const form = new FormData();
      form.append("file", file);

      const res = await api.post("/media/upload", form);
      return res.data as Media;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["posts"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}
