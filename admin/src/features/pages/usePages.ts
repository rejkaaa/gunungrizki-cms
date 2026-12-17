import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { Media } from "@/features/posts/usePosts";
import type {
  HydratedPageLayoutData,
  PersistedPageLayoutData,
} from "./page-layout";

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
  id: string | null;
  key: StaticMenuLinkKey;
  defaultLabel: string;
  label: string;
  customLabel: string | null;
  href: string;
  originalLocation: "PRODUCTS" | "ARTIKEL" | "LAPORAN";
  originalOrder: number;
  groupId: string | null;
  headerPosition: HeaderMenuPosition | null;
  order: number;
};

export type StaticMenuLinkSummary = StaticMenuLinkCatalogItem & {
  id: string;
  label: string;
  customLabel: string | null;
  order: number;
};

export type ExternalMenuLinkSummary = {
  id: string;
  label: string;
  href: string;
  order: number;
  groupId: string;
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
  externalLinks?: ExternalMenuLinkSummary[];
};

export type PublishedNavigationPage = Pick<
  PageSummary,
  "id" | "title" | "slug" | "status" | "isMenuGroup" | "headerPosition" | "order" | "parentId"
> & {
  children?: { id: string; title: string; slug: string | null; order: number }[];
  staticLinks?: StaticMenuLinkSummary[];
  externalLinks?: ExternalMenuLinkSummary[];
};

export type PublishedPageNavigation = {
  pages: PublishedNavigationPage[];
  staticLinksCatalog: StaticMenuLinkCatalogItem[];
  assignedStaticLinkKeys: StaticMenuLinkKey[];
  productCategories: { id: string; name: string; slug: string; order: number }[];
};

export type PageDetail = PageSummary & {
  content: string;
  layoutData: HydratedPageLayoutData | null;
  metaTitle: string | null;
  metaDescription: string | null;
  featuredImage: Media | null;
  ogImage?: Media | null;
  noindex?: boolean;
};

export type PagePayload = {
  title: string;
  content?: string;
  layoutData?: PersistedPageLayoutData;
  slug?: string;
  status?: "DRAFT" | "PUBLISHED";
  isMenuGroup?: boolean;
  headerPosition?: HeaderMenuPosition;
  order?: number;
  parentId?: string | null;
  featuredImageId?: string | null;
  metaTitle?: string;
  metaDescription?: string;
  ogImageId?: string | null;
  noindex?: boolean;
};

export type PageMenuOrderUpdate =
  | { kind: "PAGE"; id: string; order: number; parentId: string | null }
  | { kind: "STATIC_LINK"; id: string; order: number }
  | { kind: "EXTERNAL_LINK"; id: string; order: number };

export function usePages() {
  return useQuery({
    queryKey: ["pages"],
    queryFn: async () => {
      const res = await api.get("/pages");
      return res.data as PageSummary[];
    },
  });
}

export function usePublishedPageNavigation() {
  return useQuery({
    queryKey: ["pages", "published-navigation"],
    queryFn: async () => {
      const res = await api.get("/pages/published-navigation");
      return res.data as PublishedPageNavigation;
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

export function useReorderPageMenuItems() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (items: PageMenuOrderUpdate[]) => {
      const res = await api.patch("/pages/reorder", { items });
      return res.data as { message: string };
    },
    onSettled: () => {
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
      groupId?: string | null;
      key: StaticMenuLinkKey;
      label: string;
      order: number;
      headerPosition?: HeaderMenuPosition | null;
    }) => {
      const { groupId, ...payload } = input;
      const path = groupId
        ? `/pages/${groupId}/static-links`
        : "/pages/static-links";
      const res = await api.post(path, payload);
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

export function useSaveExternalMenuLink() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (input: {
      groupId: string;
      id?: string;
      label: string;
      href: string;
      order: number;
    }) => {
      const { groupId, id, ...payload } = input;
      const res = id
        ? await api.patch(`/pages/${groupId}/external-links/${id}`, payload)
        : await api.post(`/pages/${groupId}/external-links`, payload);
      return res.data as ExternalMenuLinkSummary;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["pages"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useRemoveExternalMenuLink() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: ({ groupId, linkId }: { groupId: string; linkId: string }) =>
      api.delete(`/pages/${groupId}/external-links/${linkId}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["pages"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}
