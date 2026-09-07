import { AlertTriangle } from "lucide-react";

/** Ditampilkan saat pengambilan data gagal (fetchJson mengembalikan null). */
export function GagalMemuat({ pesan }: { pesan?: string }) {
  return (
    <div className="mt-12 flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 p-6 text-left">
      <AlertTriangle size={20} className="mt-0.5 shrink-0 text-amber-600" />
      <div>
        <p className="font-medium text-amber-900">
          {pesan ?? "Data sedang tidak dapat dimuat"}
        </p>
        <p className="mt-1 text-sm text-amber-800">
          Terjadi gangguan sementara. Silakan muat ulang halaman ini beberapa
          saat lagi.
        </p>
      </div>
    </div>
  );
}

/** Ditampilkan saat data berhasil diambil tapi memang belum ada isinya. */
export function BelumAdaKonten({ pesan }: { pesan: string }) {
  return (
    <p className="mt-12 rounded-lg border border-dashed border-slate-300 p-12 text-center text-slate-500">
      {pesan}
    </p>
  );
}
