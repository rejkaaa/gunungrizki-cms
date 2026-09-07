import { useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  CheckCircle2,
  Clock3,
  Loader2,
  UploadCloud,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { getApiErrorMessage } from "@/lib/api";
import { unggahSatuBerkas } from "@/features/media/useMedia";

const TIPE_DIIZINKAN = ["image/jpeg", "image/png", "image/webp"];
const MAKS_UKURAN = 10 * 1024 * 1024; // 10 MB, samakan dengan MAX_FILE_SIZE di backend
const MAKS_BERKAS = 20;

type StatusUnggah = "menunggu" | "proses" | "selesai" | "gagal";

type ItemAntrean = {
  key: string;
  nama: string;
  ukuran: number;
  file: File;
  status: StatusUnggah;
  alasan?: string;
};

function formatUkuran(byte: number) {
  if (byte < 1024) return `${byte} B`;
  if (byte < 1024 * 1024) return `${(byte / 1024).toFixed(0)} KB`;
  return `${(byte / 1024 / 1024).toFixed(1)} MB`;
}

type Props = {
  /** Dipanggil setelah seluruh antrean selesai diproses. */
  onSelesai?: () => void;
};

export function BulkUpload({ onSelesai }: Props) {
  const [antrean, setAntrean] = useState<ItemAntrean[]>([]);
  const [seret, setSeret] = useState(false);
  const [sedangProses, setSedangProses] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  // Penghitung untuk dragenter/dragleave — lihat penjelasan di bawah komponen.
  const penghitungSeret = useRef(0);

  const queryClient = useQueryClient();

  /** Memisahkan berkas yang layak diunggah dari yang langsung ditolak. */
  function saring(daftar: File[]) {
    const diterima: File[] = [];
    const ditolak: { nama: string; alasan: string }[] = [];

    for (const file of daftar) {
      if (!TIPE_DIIZINKAN.includes(file.type)) {
        ditolak.push({ nama: file.name, alasan: "Bukan gambar JPG/PNG/WebP" });
        continue;
      }
      if (file.size > MAKS_UKURAN) {
        ditolak.push({ nama: file.name, alasan: "Ukuran melebihi 10 MB" });
        continue;
      }
      diterima.push(file);
    }

    return { diterima, ditolak };
  }

  async function proses(daftar: File[]) {
    if (sedangProses) return;
    if (daftar.length === 0) return;

    if (daftar.length > MAKS_BERKAS) {
      toast.error(`Maksimal ${MAKS_BERKAS} berkas sekali unggah`);
      return;
    }

    const { diterima, ditolak } = saring(daftar);

    // Berkas yang ditolak tetap ditampilkan di antrean supaya pengguna tahu.
    const awal: ItemAntrean[] = [
      ...diterima.map((file, i) => ({
        key: `${Date.now()}-ok-${i}`,
        nama: file.name,
        ukuran: file.size,
        file,
        status: "menunggu" as StatusUnggah,
      })),
      ...ditolak.map((t, i) => ({
        key: `${Date.now()}-no-${i}`,
        nama: t.nama,
        ukuran: 0,
        file: new File([], t.nama),
        status: "gagal" as StatusUnggah,
        alasan: t.alasan,
      })),
    ];

    setAntrean(awal);

    if (diterima.length === 0) {
      toast.error("Tidak ada berkas yang bisa diunggah");
      return;
    }

    setSedangProses(true);

    // Hitung pakai variabel biasa, BUKAN dari state.
    // State di dalam fungsi async ini terkunci pada nilai saat render — kalau
    // dibaca dari state, hasilnya selalu nol.
    let jumlahSelesai = 0;
    let jumlahGagal = ditolak.length;

    for (let i = 0; i < diterima.length; i += 1) {
      const kunci = awal[i].key;

      setAntrean((prev) =>
        prev.map((a) => (a.key === kunci ? { ...a, status: "proses" } : a)),
      );

      try {
        const hasil = await unggahSatuBerkas(diterima[i]);

        // Backend mengembalikan { berhasil, gagal }. Karena kita kirim satu
        // berkas, cukup periksa apakah ia masuk ke daftar gagal.
        if (hasil.gagal.length > 0) {
          const alasan = hasil.gagal[0].alasan;
          jumlahGagal += 1;
          setAntrean((prev) =>
            prev.map((a) =>
              a.key === kunci ? { ...a, status: "gagal", alasan } : a,
            ),
          );
        } else {
          jumlahSelesai += 1;
          setAntrean((prev) =>
            prev.map((a) =>
              a.key === kunci ? { ...a, status: "selesai" } : a,
            ),
          );
        }
      } catch (err) {
        jumlahGagal += 1;
        const alasan = getApiErrorMessage(err);
        setAntrean((prev) =>
          prev.map((a) =>
            a.key === kunci ? { ...a, status: "gagal", alasan } : a,
          ),
        );
      }
    }

    setSedangProses(false);

    // Segarkan grid media supaya gambar baru langsung muncul.
    await queryClient.invalidateQueries({ queryKey: ["media"] });

    if (jumlahSelesai > 0) {
      toast.success(`${jumlahSelesai} gambar berhasil diunggah`);
    }
    if (jumlahGagal > 0) {
      toast.error(`${jumlahGagal} berkas gagal — lihat daftar di bawah`);
    }

    onSelesai?.();
  }

  function pilihBerkas(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    // Kosongkan input supaya berkas yang sama bisa dipilih ulang setelah gagal.
    e.target.value = "";
    proses(files);
  }

  return (
    <div className="mb-6">
      <div
        onDragEnter={(e) => {
          e.preventDefault();
          penghitungSeret.current += 1;
          setSeret(true);
        }}
        onDragOver={(e) => {
          e.preventDefault();
        }}
        onDragLeave={(e) => {
          e.preventDefault();
          penghitungSeret.current -= 1;
          if (penghitungSeret.current <= 0) {
            penghitungSeret.current = 0;
            setSeret(false);
          }
        }}
        onDrop={(e) => {
          e.preventDefault();
          penghitungSeret.current = 0;
          setSeret(false);
          proses(Array.from(e.dataTransfer.files));
        }}
        className={`rounded-lg border-2 border-dashed p-8 text-center transition ${
          seret
            ? "border-brand-500 bg-brand-50"
            : "border-slate-300 bg-slate-50/50"
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp"
          onChange={pilihBerkas}
          className="hidden"
        />

        <UploadCloud
          size={32}
          className={`mx-auto mb-3 ${seret ? "text-brand-600" : "text-slate-400"}`}
        />

        <p className="text-sm text-slate-600">
          Seret gambar ke sini, atau{" "}
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={sedangProses}
            className="font-medium text-brand-600 hover:underline disabled:opacity-50"
          >
            pilih dari komputer
          </button>
        </p>

        <p className="mt-1 text-xs text-slate-400">
          JPG, PNG, atau WebP. Maksimal 10 MB per berkas, {MAKS_BERKAS} berkas
          sekali unggah.
        </p>

        {sedangProses && (
          <p className="mt-3 flex items-center justify-center gap-2 text-sm text-slate-600">
            <Loader2 size={14} className="animate-spin" />
            Sedang mengunggah, jangan tutup halaman ini
          </p>
        )}
      </div>

      {antrean.length > 0 && (
        <div className="mt-4 rounded-lg border border-slate-200 bg-white">
          <div className="flex items-center justify-between border-b border-slate-200 px-4 py-2.5">
            <p className="text-sm font-medium text-slate-700">
              Antrean unggah (
              {antrean.filter((a) => a.status === "selesai").length}/
              {antrean.length})
            </p>
            {!sedangProses && (
              <button
                type="button"
                onClick={() => setAntrean([])}
                className="text-xs text-slate-500 hover:text-slate-700"
              >
                Bersihkan daftar
              </button>
            )}
          </div>

          <ul className="divide-y divide-slate-100">
            {antrean.map((item) => (
              <li
                key={item.key}
                className="flex items-center gap-3 px-4 py-2.5 text-sm"
              >
                <IkonStatus status={item.status} />

                <span className="flex-1 truncate text-slate-700">
                  {item.nama}
                </span>

                {item.status === "gagal" ? (
                  <span className="max-w-[45%] truncate text-xs text-red-600">
                    {item.alasan}
                  </span>
                ) : (
                  <span className="text-xs text-slate-400">
                    {item.ukuran > 0 ? formatUkuran(item.ukuran) : ""}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function IkonStatus({ status }: { status: StatusUnggah }) {
  if (status === "menunggu") {
    return <Clock3 size={16} className="shrink-0 text-slate-400" />;
  }
  if (status === "proses") {
    return (
      <Loader2 size={16} className="shrink-0 animate-spin text-brand-600" />
    );
  }
  if (status === "selesai") {
    return <CheckCircle2 size={16} className="shrink-0 text-emerald-600" />;
  }
  return <XCircle size={16} className="shrink-0 text-red-600" />;
}
