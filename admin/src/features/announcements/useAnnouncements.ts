import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { Media } from "@/features/posts/usePosts";

export type AnnouncementLevel = "CRITICAL" | "IMPORTANT" | "INFO";

export type Announcement = {
  id: string;
  title: string;
  summary: string;
  body: string | null;
  level: AnnouncementLevel;
  showPopup: boolean;
  imageOnly: boolean;
  linkUrl: string | null;
  linkText: string | null;
  imageId: string | null;
  image: Media | null;
  imageAlt: string | null;
  startsAt: string | null;
  endsAt: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

export type AnnouncementPayload = {
  title: string;
  summary: string;
  body: string | null;
  level: AnnouncementLevel;
  showPopup: boolean;
  imageOnly: boolean;
  linkUrl: string | null;
  linkText: string | null;
  imageId: string | null;
  imageAlt: string | null;
  startsAt: string | null;
  endsAt: string | null;
  isActive: boolean;
};

export type AnnouncementStatus = "live" | "scheduled" | "ended" | "hidden";

export const LEVEL_LABEL: Record<AnnouncementLevel, string> = {
  CRITICAL: "Kritis",
  IMPORTANT: "Penting",
  INFO: "Info",
};

export const STATUS_LABEL: Record<AnnouncementStatus, string> = {
  live: "Live",
  scheduled: "Scheduled",
  ended: "Ended",
  hidden: "Hidden",
};

/** Status tayang berdasarkan saklar aktif dan jendela waktu. */
export function announcementStatus(
  a: Pick<Announcement, "isActive" | "startsAt" | "endsAt">,
  now: number = Date.now(),
): AnnouncementStatus {
  if (!a.isActive) return "hidden";
  if (a.startsAt && new Date(a.startsAt).getTime() > now) return "scheduled";
  if (a.endsAt && new Date(a.endsAt).getTime() <= now) return "ended";
  return "live";
}

export function useAnnouncements() {
  return useQuery({
    queryKey: ["announcements"],
    queryFn: async () => {
      const res = await api.get("/announcements");
      return res.data as Announcement[];
    },
  });
}

export function useCreateAnnouncement() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: AnnouncementPayload) => {
      const res = await api.post("/announcements", payload);
      return res.data as Announcement;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["announcements"] }),
  });
}

export function useUpdateAnnouncement() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      ...payload
    }: Partial<AnnouncementPayload> & { id: string }) => {
      const res = await api.patch(`/announcements/${id}`, payload);
      return res.data as Announcement;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["announcements"] }),
  });
}

export function useDeleteAnnouncement() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/announcements/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["announcements"] }),
  });
}
