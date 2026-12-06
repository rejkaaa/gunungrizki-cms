import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { Media } from "@/features/posts/usePosts";
import type { ProductCategory } from "./useProductCategories";

export type ProductSpecialType = "TABUNGAN" | "DEPOSITO" | "KREDIT";

export type ProductCalcMethod =
  | "TABUNGAN_MAJEMUK"
  | "DEPOSITO_SEDERHANA"
  | "KREDIT_FLAT"
  | "KREDIT_ANUITAS"
  | "KREDIT_FLAT_ANUITAS";
export type ProductRateUnit = "PER_TAHUN" | "PER_BULAN";
export type ProductRateKind = "TENOR" | "SALDO";

export type ProductRateRow = { fromValue: string; toValue: string | null; rate: string };
export type ProductSpecRow = { label: string; value: string };

/** Pengaturan kalkulator per produk. Semua nominal berupa string angka dari API. */
export type ProductCalcFields = {
  calcMethod: ProductCalcMethod | null;
  rateUnit: ProductRateUnit | null;
  rateKind: ProductRateKind | null;
  amountMax: string | null;
  amountStep: string | null;
  amountDefault: string | null;
  monthlyMin: string | null;
  monthlyStep: string | null;
  taxRate: string | null;
  taxThreshold: string | null;
  provisionRate: string | null;
  insuranceRate: string | null;
};

export type Product = ProductCalcFields & {
  specs: ProductSpecRow[];
  rates: ProductRateRow[];
  id: string;
  categoryId: string;
  category: ProductCategory;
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

export type ProductPayload = Partial<ProductCalcFields> & {
  specs?: ProductSpecRow[];
  rates?: ProductRateRow[];
  categoryId: string;
  name: string;
  content?: string;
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
