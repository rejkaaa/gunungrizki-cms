import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";

export type PagePdfAsset = {
  id: string;
  filename: string;
  mimeType: "application/pdf";
  size: number;
  createdAt: string;
};

const configuredApiBase = import.meta.env.VITE_API_URL.replace(/\/+$/, "");
const API_BASE = /\/api$/i.test(configuredApiBase)
  ? configuredApiBase
  : `${configuredApiBase}/api`;

export function pagePdfAssetUrl(
  id: string,
  action: "preview" | "download" = "preview",
) {
  return (
    API_BASE +
    "/page-assets/pdf/" +
    encodeURIComponent(id) +
    "/" +
    action
  );
}

export function usePagePdfAssets() {
  return useQuery({
    queryKey: ["page-assets", "pdf"],
    queryFn: async () => {
      const response = await api.get("/page-assets/pdf");
      return response.data as PagePdfAsset[];
    },
  });
}

export function useUploadPagePdfAsset() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (file: File) => {
      const form = new FormData();
      form.append("file", file);
      const response = await api.post("/page-assets/pdf", form);
      return response.data as PagePdfAsset;
    },
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["page-assets", "pdf"] }),
  });
}
