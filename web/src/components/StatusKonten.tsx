import { AlertTriangle } from "lucide-react";

/** Ditampilkan saat pengambilan data gagal (fetchJson mengembalikan null). */
export function GagalMemuat({ pesan }: { pesan?: string }) {
  return (
    <div className="mt-10 flex items-start gap-3 border-l-2 border-oranye-tombol bg-[#e8ece9] p-5 text-left">
      <AlertTriangle size={19} className="mt-0.5 shrink-0 text-oranye-tombol" />
      <div>
        <p className="font-medium text-basalt">
          {pesan ?? "Data sedang tidak dapat dimuat"}
        </p>
        <p className="mt-1 text-sm text-kabut">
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
    <p className="mt-10 border-t border-[#d6dcd8] py-10 text-sm text-kabut">
      {pesan}
    </p>
  );
}
