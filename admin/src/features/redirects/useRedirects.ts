import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";

export type RedirectRule = {
  id: string;
  fromPath: string;
  toPath: string;
  auto: boolean;
  createdAt: string;
};

export function useRedirects() {
  return useQuery({
    queryKey: ["redirects"],
    queryFn: async () => (await api.get("/redirects")).data as RedirectRule[],
  });
}

export function useCreateRedirect() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: { fromPath: string; toPath: string }) =>
      (await api.post("/redirects", payload)).data as RedirectRule,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["redirects"] }),
  });
}

export function useDeleteRedirect() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => (await api.delete(`/redirects/${id}`)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["redirects"] }),
  });
}
