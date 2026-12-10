import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { Media } from "@/features/posts/usePosts";

export type ProductCategorySpecialType = "TABUNGAN" | "DEPOSITO" | "KREDIT";

export type ProductCategory = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  order: number;
  specialType: ProductCategorySpecialType | null;
  image: Media | null;
  imageFocalX: number;
  imageFocalY: number;
  metaTitle?: string | null;
  metaDescription?: string | null;
  ogImage?: Media | null;
  createdAt?: string;
  updatedAt?: string;
  _count?: { products: number };
};

export type ProductCategoryPayload = {
  name: string;
  description?: string;
  order?: number;
  imageId?: string | null;
  imageFocalX?: number;
  imageFocalY?: number;
  metaTitle?: string;
  metaDescription?: string;
  ogImageId?: string | null;
};

function refreshProductCatalogue(queryClient: ReturnType<typeof useQueryClient>) {
  queryClient.invalidateQueries({ queryKey: ["product-categories"] });
  queryClient.invalidateQueries({ queryKey: ["products"] });
  queryClient.invalidateQueries({ queryKey: ["dashboard"] });
}

export function useProductCategories() {
  return useQuery({
    queryKey: ["product-categories"],
    queryFn: async () => {
      const response = await api.get("/product-categories/admin");
      return response.data as ProductCategory[];
    },
  });
}

export function useCreateProductCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: ProductCategoryPayload) => {
      const response = await api.post("/product-categories", payload);
      return response.data as ProductCategory;
    },
    onSuccess: () => refreshProductCatalogue(queryClient),
  });
}

export function useUpdateProductCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...payload }: ProductCategoryPayload & { id: string }) => {
      const response = await api.patch(`/product-categories/${id}`, payload);
      return response.data as ProductCategory;
    },
    onSuccess: () => refreshProductCatalogue(queryClient),
  });
}

export function useDeleteProductCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const response = await api.delete(`/product-categories/${id}`);
      return response.data as { message: string };
    },
    onSuccess: () => refreshProductCatalogue(queryClient),
  });
}
