import { useState } from "react";
import { ImagePlus } from "lucide-react";
import {
  useSliders,
  useCreateSlider,
  useReorderSliders,
} from "@/features/sliders/useSliders";
import { MediaDialog } from "@/components/media/FeaturedImagePicker";
import { getApiErrorMessage } from "@/lib/api";
import { KartuSlider } from "./KartuSlider";
import { toast } from "sonner";

export function SliderListPage() {
  const { data: sliders, isLoading, isError, error } = useSliders();
  const createSlider = useCreateSlider();
  const reorder = useReorderSliders();

  const [bukaMedia, setBukaMedia] = useState(false);

  function geser(index: number, arah: -1 | 1) {
    if (!sliders) return;

    const tujuan = index + arah;
    if (tujuan < 0 || tujuan >= sliders.length) return;

    const baru = [...sliders];
    [baru[index], baru[tujuan]] = [baru[tujuan], baru[index]];

    reorder.mutate(baru.map((s) => s.id));
  }

  const jumlahAktif = sliders?.filter((s) => s.isActive).length ?? 0;

  return (
    <div className="p-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-slate-800">
            Slider Beranda
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Banner yang tampil bergantian di bagian atas beranda.
          </p>
        </div>

        <button
          onClick={() => setBukaMedia(true)}
          className="flex items-center gap-2 rounded-md bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
        >
          <ImagePlus size={16} />
          Tambah banner
        </button>
      </div>

      {isLoading && <p className="text-sm text-slate-500">Memuat banner...</p>}

      {isError && (
        <p className="rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">
          {getApiErrorMessage(error)}
        </p>
      )}

      {sliders && sliders.length > 0 && jumlahAktif === 0 && (
        <p className="mb-4 rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Tidak ada banner yang aktif. Bagian slider tidak akan tampil di
          beranda.
        </p>
      )}

      {sliders && sliders.length === 0 && (
        <div className="rounded-lg border border-dashed border-slate-300 p-12 text-center">
          <p className="text-slate-600">Belum ada banner.</p>
          <button
            onClick={() => setBukaMedia(true)}
            className="mt-2 text-sm font-medium text-brand-600 hover:underline"
          >
            Tambah banner pertama
          </button>
        </div>
      )}

      <div className="space-y-4">
        {sliders?.map((slider, index) => (
          <KartuSlider
            key={slider.id}
            slider={slider}
            index={index}
            total={sliders.length}
            onGeser={geser}
          />
        ))}
      </div>

      {bukaMedia && (
        <MediaDialog
          onClose={() => setBukaMedia(false)}
          onSelect={async (media) => {
            setBukaMedia(false);

            try {
              await createSlider.mutateAsync({ imageId: media.id });
              toast.success("Slider berhasil dibuat");
            } catch (err) {
              toast.error(getApiErrorMessage(err));
            }
          }}
        />
      )}
    </div>
  );
}
