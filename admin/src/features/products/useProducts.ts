import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { Media } from "@/features/posts/usePosts";

export type ProductType = "TABUNGAN" | "DEPOSITO" | "KREDIT";

export type Product = {
  id: string;
  type: ProductType;
  name: string;
  slug: string;
  summary: string | null;
  content: string;
  status: "DRAFT" | "PUBLISHED";
  order: number;
  featuredImage: Media | null;
  updatedAt: string;
  interestRate: string | null;
  interestNote: string | null;
  minimumAmount: string | null;
  adminFee: string | null;
  tenorMonthsMin: number | null;
  tenorMonthsMax: number | null;
  requirements: { id: string; text: string; order: number }[];
  benefits: { id: string; text: string; order: number }[];
};

export type ProductPayload = {
  type: ProductType;
  name: string;
  content: string;
  summary?: string;
  slug?: string;
  status?: "DRAFT" | "PUBLISHED";
  order?: number;
  featuredImageId?: string | null;
  interestRate?: string | null;
  interestNote?: string | null;
  minimumAmount?: string | null;
  adminFee?: string | null;
  tenorMonthsMin?: number | null;
  tenorMonthsMax?: number | null;
  requirements?: string[];
  benefits?: string[];
};

export const LABEL_TIPE: Record<ProductType, string> = {
  TABUNGAN: "Tabungan",
  DEPOSITO: "Deposito",
  KREDIT: "Kredit",
};

export function useProducts() {
  return useQuery({
    queryKey: ["products"],
    queryFn: async () => {
      const res = await api.get("/products");
      return res.data as Product[];
    },
  });
}

export function useProduct(id?: string) {
  return useQuery({
    queryKey: ["products", id],
    queryFn: async () => {
      const res = await api.get(`/products/${id}`);
      return res.data as Product;
    },
    enabled: Boolean(id),
  });
}

export function useCreateProduct() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (payload: ProductPayload) => {
      const res = await api.post("/products", payload);
      return res.data as Product;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["products"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useUpdateProduct(id: string) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (payload: Partial<ProductPayload>) => {
      const res = await api.patch(`/products/${id}`, payload);
      return res.data as Product;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["products"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useDeleteProduct() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => api.delete(`/products/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["products"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}
