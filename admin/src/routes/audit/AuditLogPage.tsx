import { SelectControl } from "@/components/ui/SelectControl";
import { useState } from "react";
import { Download } from "lucide-react";
import {
  useAuditLogs,
  LABEL_AKSI,
  WARNA_AKSI,
  LABEL_ENTITAS,
} from "@/features/audit/useAuditLogs";
import { exportAuditLogs, getApiErrorMessage } from "@/lib/api";
import { toast } from "sonner";

function formatWaktu(iso: string) {
  return new Date(iso).toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function tanggalHariIni() {
  return new Date().toISOString().slice(0, 10);
}

function tanggalAwalTahun() {
  return `${new Date().getFullYear()}-01-01`;
}

export function AuditLogPage() {
  const [page, setPage] = useState(1);
  const [entity, setEntity] = useState("");
  const [action, setAction] = useState("");
  const [dari, setDari] = useState(tanggalAwalTahun);
  const [sampai, setSampai] = useState(tanggalHariIni);
  const [sedangEkspor, setSedangEkspor] = useState(false);

  const { data, isLoading, isError, error } = useAuditLogs({
    page,
    entity,
    action,
  });

  async function unduhCsv() {
    if (!dari || !sampai) {
      toast.error("Tentukan tanggal mulai dan tanggal akhir");
      return;
    }

    if (dari > sampai) {
      toast.error("Tanggal mulai tidak boleh setelah tanggal akhir");
      return;
    }

    setSedangEkspor(true);

    try {
      const response = await exportAuditLogs(dari, sampai);
      const url = URL.createObjectURL(response.data);
      const link = document.createElement("a");

      link.href = url;
      link.download = `audit-log-${dari}-sd-${sampai}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);

      toast.success("Audit log berhasil diekspor");
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSedangEkspor(false);
    }
  }

  return (
    <div className="p-8">
      <div className="mb-6">
        <h1 className="text-xl font-semibold text-slate-800">
          Catatan Aktivitas
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Riwayat perubahan konten dan aktivitas masuk sistem.
        </p>
      </div>

      <div className="mb-4 flex flex-wrap items-end gap-3 rounded-lg border border-slate-200 bg-white p-4">
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600">
            Dari tanggal
          </label>
          <input
            type="date"
            value={dari}
            onChange={(e) => setDari(e.target.value)}
            className="rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600">
            Sampai tanggal
          </label>
          <input
            type="date"
            value={sampai}
            onChange={(e) => setSampai(e.target.value)}
            className="rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500"
          />
        </div>

        <button
          type="button"
          onClick={unduhCsv}
          disabled={sedangEkspor}
          className="flex items-center gap-2 rounded-md bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50"
        >
          <Download size={16} />
          {sedangEkspor ? "Menyiapkan..." : "Ekspor CSV"}
        </button>
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <SelectControl
          value={entity}
          onChange={(e) => {
            setEntity(e.target.value);
            setPage(1);
          }}
          className="rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500"
        >
          <option value="">Semua objek</option>
          {Object.entries(LABEL_ENTITAS).map(([nilai, label]) => (
            <option key={nilai} value={nilai}>
              {label}
            </option>
          ))}
        </SelectControl>

        <SelectControl
          value={action}
          onChange={(e) => {
            setAction(e.target.value);
            setPage(1);
          }}
          className="rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500"
        >
          <option value="">Semua aksi</option>
          {Object.entries(LABEL_AKSI).map(([nilai, label]) => (
            <option key={nilai} value={nilai}>
              {label}
            </option>
          ))}
        </SelectControl>

        {(entity || action) && (
          <button
            onClick={() => {
              setEntity("");
              setAction("");
              setPage(1);
            }}
            className="text-sm text-slate-500 hover:text-slate-700"
          >
            Hapus penyaring
          </button>
        )}

        {data && (
          <span className="ml-auto text-sm text-slate-500">
            {data.meta.total} catatan
          </span>
        )}
      </div>

      {isLoading && <p className="text-sm text-slate-500">Memuat catatan...</p>}

      {isError && (
        <p className="rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">
          {getApiErrorMessage(error)}
        </p>
      )}

      {data && data.data.length === 0 && (
        <p className="rounded-lg border border-dashed border-slate-300 p-12 text-center text-slate-500">
          Tidak ada catatan yang cocok.
        </p>
      )}

      {data && data.data.length > 0 && (
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
          <table className="w-full text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-left text-slate-600">
              <tr>
                <th className="w-44 px-4 py-3 font-medium">Waktu</th>
                <th className="w-28 px-4 py-3 font-medium">Aksi</th>
                <th className="px-4 py-3 font-medium">Keterangan</th>
                <th className="w-44 px-4 py-3 font-medium">Pelaku</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.data.map((log) => (
                <tr key={log.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 text-slate-500">
                    {formatWaktu(log.createdAt)}
                  </td>

                  <td className="px-4 py-3">
                    <span
                      className={`rounded px-2 py-0.5 text-xs font-medium ${WARNA_AKSI[log.action]}`}
                    >
                      {LABEL_AKSI[log.action]}
                    </span>
                  </td>

                  <td className="px-4 py-3">
                    <p className="text-slate-800">{log.summary ?? "—"}</p>
                    <p className="text-xs text-slate-400">
                      {LABEL_ENTITAS[log.entity] ?? log.entity}
                      {log.ipAddress && ` · ${log.ipAddress}`}
                    </p>
                  </td>

                  <td className="px-4 py-3">
                    {log.user ? (
                      <>
                        <p className="text-slate-700">{log.user.name}</p>
                        <p className="truncate text-xs text-slate-400">
                          {log.user.email}
                        </p>
                      </>
                    ) : (
                      <span className="text-slate-400">Tidak dikenali</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {data && data.meta.totalPages > 1 && (
        <div className="mt-4 flex items-center justify-between text-sm">
          <p className="text-slate-500">
            Halaman {data.meta.page} dari {data.meta.totalPages}
          </p>
          <div className="flex gap-2">
            <button
              onClick={() => setPage((p) => p - 1)}
              disabled={page === 1}
              className="rounded-md border border-slate-300 px-3 py-1.5 disabled:opacity-40"
            >
              Sebelumnya
            </button>
            <button
              onClick={() => setPage((p) => p + 1)}
              disabled={page >= data.meta.totalPages}
              className="rounded-md border border-slate-300 px-3 py-1.5 disabled:opacity-40"
            >
              Berikutnya
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
