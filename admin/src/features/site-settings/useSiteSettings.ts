import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { Media } from "@/features/posts/usePosts";

export type SiteSettings = {
  id: string;
  defaultOgImageId: string | null;
  defaultOgImage: Media | null;
  siteDescription: string | null;
};

export type SiteSettingsPayload = {
  defaultOgImageId?: string | null;
  siteDescription?: string | null;
};

export function useSiteSettings() {
  return useQuery({
    queryKey: ["site-settings"],
    queryFn: async () => {
      const res = await api.get("/site-settings");
      return res.data as SiteSettings;
    },
  });
}

export function useUpdateSiteSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: SiteSettingsPayload) => {
      const res = await api.patch("/site-settings", payload);
      return res.data as SiteSettings;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["site-settings"] }),
  });
}
