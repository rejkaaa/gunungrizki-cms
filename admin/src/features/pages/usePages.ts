import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { Media } from "@/features/posts/usePosts";
import type { PageLayoutData } from "./page-layout";

export type HeaderMenuPosition =
  | "BEFORE_PROFILE"
  | "AFTER_PROFILE"
  | "AFTER_PRODUCTS"
  | "AFTER_ARTICLES"
  | "AFTER_REPORTS";

export type StaticMenuLinkKey =
  | "PRODUCT_TABUNGAN"
  | "PRODUCT_DEPOSITO"
  | "PRODUCT_KREDIT"
  | "ARTIKEL"
  | "LAPORAN";

export type StaticMenuLinkCatalogItem = {
  key: StaticMenuLinkKey;
  defaultLabel: string;
  href: string;
  originalLocation: "PRODUCTS" | "ARTIKEL" | "LAPORAN";
  originalOrder: number;
};

export type StaticMenuLinkSummary = StaticMenuLinkCatalogItem & {
  id: string;
  label: string;
  customLabel: string | null;
  order: number;
};

export type PageSummary = {
  id: string;
  title: string;
  slug: string | null;
  status: "DRAFT" | "PUBLISHED";
  isMenuGroup: boolean;
  headerPosition: HeaderMenuPosition | null;
  order: number;
  parentId: string | null;
  updatedAt: string;
  children?: PageSummary[];
  staticLinks?: StaticMenuLinkSummary[];
};

export type PageDetail = PageSummary & {
  content: string;
  layoutData: PageLayoutData | null;
  metaTitle: string | null;
  metaDescription: string | null;
  featuredImage: Media | null;
};

export type PagePayload = {
  title: string;
  content?: string;
  layoutData?: PageLayoutData;
  slug?: string;
  status?: "DRAFT" | "PUBLISHED";
  isMenuGroup?: boolean;
  headerPosition?: HeaderMenuPosition;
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
      qc.invalidateQueries({ queryKey: ["pages"] });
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
      qc.invalidateQueries({ queryKey: ["pages"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useDeletePage() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => api.delete(`/pages/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["pages"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useStaticMenuLinkCatalog() {
  return useQuery({
    queryKey: ["pages", "static-links-catalog"],
    queryFn: async () => {
      const res = await api.get("/pages/static-links/catalog");
      return res.data as StaticMenuLinkCatalogItem[];
    },
  });
}

export function useSaveStaticMenuLink() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (input: {
      groupId: string;
      key: StaticMenuLinkKey;
      label: string;
      order: number;
    }) => {
      const { groupId, ...payload } = input;
      const res = await api.post(`/pages/${groupId}/static-links`, payload);
      return res.data as StaticMenuLinkSummary;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["pages"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useRemoveStaticMenuLink() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: ({ groupId, linkId }: { groupId: string; linkId: string }) =>
      api.delete(`/pages/${groupId}/static-links/${linkId}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["pages"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}
