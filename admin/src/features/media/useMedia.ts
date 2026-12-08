import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { Media } from "@/features/posts/usePosts";

export const MEDIA_BASE = import.meta.env.VITE_API_URL.replace("/api", "");

export function mediaUrl(
  media: Pick<Media, "storedName">,
  size?: "thumb" | "medium" | "large",
) {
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
        meta: { page: number; limit: number; total: number; totalPages: number };
      };
    },
  });
}

export function useInfiniteMediaList(search: string) {
  return useInfiniteQuery({
    queryKey: ["media", "picker", search],
    initialPageParam: 1,
    queryFn: async ({ pageParam }) => {
      const res = await api.get("/media", {
        params: { page: pageParam, limit: 24, search: search || undefined },
      });
      return res.data as {
        data: Media[];
        meta: { page: number; limit: number; total: number; totalPages: number };
      };
    },
    getNextPageParam: (lastPage) =>
      lastPage.meta.page < lastPage.meta.totalPages
        ? lastPage.meta.page + 1
        : undefined,
  });
}

export function useUploadMedia() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (file: File) => {
      const form = new FormData();
      form.append("file", file);

      const res = await api.post("/media/upload", form);

      // Endpoint upload tunggal mengembalikan object Media langsung.
      return res.data as Media;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["media"] }),
  });
}

export function useDeleteMedia() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: ({ id, paksa }: { id: string; paksa?: boolean }) =>
      api.delete(`/media/${id}`, {
        params: { paksa: paksa ? "true" : undefined },
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["media"] }),
  });
}

/**
 * Mengunggah SATU berkas ke endpoint upload-multiple.
 * Sengaja satu per satu supaya kemajuan tiap berkas terlihat di UI.
 * Tidak memakai useMutation karena dipanggil di dalam loop manual.
 */
export async function unggahSatuBerkas(file: File) {
  const form = new FormData();
  form.append("files", file);

  const res = await api.post("/media/upload-multiple", form);
  return res.data as {
    berhasil: Media[];
    gagal: { filename: string; alasan: string }[];
  }
};
