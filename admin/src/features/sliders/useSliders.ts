import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { Media } from "@/features/posts/usePosts";

export type Slider = {
  id: string;
  title: string | null;
  subtitle: string | null;
  description: string | null;
  linkUrl: string | null;
  linkText: string | null;
  order: number;
  isActive: boolean;
  imageId: string;
  image: Media;
  mobileImageId?: string | null;
  mobileImage?: Media | null;
  createdAt: string;
  updatedAt: string;
};

export type SliderPayload = {
  imageId: string;
  mobileImageId?: string | null;
  title?: string | null;
  subtitle?: string | null;
  description?: string | null;
  linkUrl?: string | null;
  linkText?: string | null;
  order?: number;
  isActive?: boolean;
};

export function useSliders() {
  return useQuery({
    queryKey: ["sliders"],
    queryFn: async () => {
      const res = await api.get("/sliders");
      return res.data as Slider[];
    },
  });
}

export function useCreateSlider() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (payload: SliderPayload) => {
      const res = await api.post("/sliders", payload);
      return res.data as Slider;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["sliders"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useUpdateSlider() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      ...payload
    }: Partial<SliderPayload> & { id: string }) => {
      const res = await api.patch(`/sliders/${id}`, payload);
      return res.data as Slider;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["sliders"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useReorderSliders() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: (ids: string[]) => api.patch("/sliders/reorder", { ids }),

    // Perbarui tampilan lebih dulu agar tombol panah terasa responsif
    onMutate: async (ids) => {
      await qc.cancelQueries({ queryKey: ["sliders"] });

      const sebelumnya = qc.getQueryData<Slider[]>(["sliders"]);

      if (sebelumnya) {
        const urutanBaru = ids
          .map((id) => sebelumnya.find((s) => s.id === id))
          .filter((s): s is Slider => Boolean(s));

        qc.setQueryData(["sliders"], urutanBaru);
      }

      return { sebelumnya };
    },

    onError: (_err, _ids, context) => {
      if (context?.sebelumnya) {
        qc.setQueryData(["sliders"], context.sebelumnya);
      }
    },

    onSettled: () => qc.invalidateQueries({ queryKey: ["sliders"] }),
  });
}

export function useDeleteSlider() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => api.delete(`/sliders/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["sliders"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}
