import { useRef, useState } from "react";
import { BarChart3, FileText, Trash2, Upload, X } from "lucide-react";
import {
  useDocuments,
  useCreateDocument,
  useUpdateDocument,
  useDeleteDocument,
  LABEL_KATEGORI,
  formatUkuran,
  type DocumentCategory,
  type DocumentItem,
  useDocumentDownloadStats,
} from "@/features/documents/useDocuments";
import { getApiErrorMessage } from "@/lib/api";
import { toast } from "sonner";
import { useConfirm } from "@/components/ui/ConfirmDialog";

export function DocumentListPage() {
  const { data: documents, isLoading } = useDocuments();
  const [bukaForm, setBukaForm] = useState(false);

  // Kelompokkan per tahun, terbaru dulu
  const perTahun = (documents ?? []).reduce<Record<number, DocumentItem[]>>(
    (acc, doc) => {
      (acc[doc.year] ??= []).push(doc);
      return acc;
    },
    {},
  );

  const tahunUrut = Object.keys(perTahun)
    .map(Number)
    .sort((a, b) => b - a);

  return (
    <div className="p-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-slate-800">Laporan</h1>
          <p className="mt-1 text-sm text-slate-500">
            Laporan tahunan, keuangan, dan tata kelola perusahaan.
          </p>
        </div>

        <button
          onClick={() => setBukaForm(true)}
          className="flex items-center gap-2 rounded-md bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
        >
          <Upload size={16} />
          Unggah laporan
        </button>
      </div>

      {isLoading && <p className="text-sm text-slate-500">Memuat laporan...</p>}

      {documents && documents.length === 0 && (
        <div className="rounded-lg border border-dashed border-slate-300 p-12 text-center">
          <p className="text-slate-600">Belum ada laporan.</p>
          <button
            onClick={() => setBukaForm(true)}
            className="mt-2 text-sm font-medium text-brand-600 hover:underline"
          >
            Unggah laporan pertama
          </button>
        </div>
      )}

      <div className="space-y-8">
        {tahunUrut.map((tahun) => (
          <section key={tahun}>
            <h2 className="mb-3 border-b border-slate-200 pb-2 text-sm font-semibold text-slate-700">
              {tahun}
            </h2>

            <ul className="space-y-2">
              {perTahun[tahun].map((doc) => (
                <BarisDokumen key={doc.id} doc={doc} />
              ))}
            </ul>
          </section>
        ))}
      </div>

      {bukaForm && <FormUnggah onTutup={() => setBukaForm(false)} />}
    </div>
  );
}
function BarisDokumen({ doc }: { doc: DocumentItem }) {
  const updateDoc = useUpdateDocument(doc.id);
  const deleteDoc = useDeleteDocument();
  const confirm = useConfirm();
  const [lihatStatistik, setLihatStatistik] = useState(false);
  const { data: statistik, isLoading: memuatStatistik } =
    useDocumentDownloadStats(doc.id, lihatStatistik);

  async function ubahStatus(status: "DRAFT" | "PUBLISHED") {
    try {
      await updateDoc.mutateAsync({ status });
      toast.success(
        status === "PUBLISHED"
          ? "Dokumen diterbitkan"
          : "Dokumen dikembalikan ke draf",
      );
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  }

  async function hapus() {
    const setuju = await confirm({
      judul: "Hapus dokumen",
      pesan: `"${doc.title}" akan dihapus permanen beserta berkas PDF-nya.`,
      teksSetuju: "Hapus",
      berbahaya: true,
    });

    if (!setuju) return;

    try {
      await deleteDoc.mutateAsync(doc.id);
      toast.success("Dokumen dihapus");
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  }

  const nilaiMaksimum = Math.max(...(statistik ?? []).map((item) => item.count), 1);

  return (
    <li className="rounded-lg border border-slate-200 bg-white px-4 py-3">
      <div className="flex items-center gap-3">
        <FileText size={20} className="shrink-0 text-slate-400" />

        <div className="min-w-0 flex-1">
          <p className="truncate font-medium text-slate-800">{doc.title}</p>
          <p className="text-xs text-slate-500">
            {LABEL_KATEGORI[doc.category]} &middot; PDF {formatUkuran(doc.size)}{" "}
            &middot; {doc.filename} &middot; {doc.downloadCount} unduhan
          </p>
        </div>

        <select
          value={doc.status}
          onChange={(e) => ubahStatus(e.target.value as "DRAFT" | "PUBLISHED")}
          disabled={updateDoc.isPending}
          className={`rounded-md border px-2 py-1 text-xs font-medium ${
            doc.status === "PUBLISHED"
              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
              : "border-amber-200 bg-amber-50 text-amber-700"
          }`}
        >
          <option value="DRAFT">Draf</option>
          <option value="PUBLISHED">Terbit</option>
        </select>

        <button
          type="button"
          onClick={() => setLihatStatistik((value) => !value)}
          className="rounded p-2 text-slate-500 hover:bg-slate-100"
          title="Lihat statistik unduhan"
        >
          <BarChart3 size={16} />
        </button>

        <button
          onClick={hapus}
          className="rounded p-2 text-slate-500 hover:bg-red-50 hover:text-red-600"
          title="Hapus"
        >
          <Trash2 size={16} />
        </button>
      </div>

      {lihatStatistik && (
        <div className="mt-4 border-t border-slate-100 pt-3">
          {memuatStatistik && (
            <p className="text-xs text-slate-500">Memuat statistik...</p>
          )}
          {!memuatStatistik && statistik && statistik.length === 0 && (
            <p className="text-xs text-slate-500">Belum ada data per bulan.</p>
          )}
          {statistik && statistik.length > 0 && (
            <div className="flex h-28 items-end gap-2 overflow-x-auto">
              {statistik.map((item) => (
                <div key={item.month} className="flex min-w-10 flex-col items-center gap-1">
                  <span className="text-[10px] text-slate-500">{item.count}</span>
                  <div
                    className="w-6 rounded-t bg-brand-500"
                    style={{ height: `${Math.max((item.count / nilaiMaksimum) * 80, 4)}px` }}
                    title={`${item.month}: ${item.count} unduhan`}
                  />
                  <span className="text-[10px] text-slate-400">{item.month}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </li>
  );
}

function FormUnggah({ onTutup }: { onTutup: () => void }) {
  const createDoc = useCreateDocument();
  const fileInput = useRef<HTMLInputElement>(null);

  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<DocumentCategory>("LAPORAN_TAHUNAN");
  const [year, setYear] = useState(new Date().getFullYear());

  function pilihBerkas(f: File | undefined) {
    if (!f) return;

    setFile(f);

    // Isi judul otomatis dari nama berkas kalau masih kosong
    if (!title) {
      setTitle(f.name.replace(/\.pdf$/i, "").replace(/[-_]/g, " "));
    }
  }

  async function simpan(status: "DRAFT" | "PUBLISHED") {
    if (!file) {
      toast.error("Pilih berkas PDF terlebih dahulu");
      return;
    }

    try {
      await createDoc.mutateAsync({ file, title, category, year, status });
      toast.success(`"${title}" berhasil diunggah`);
      onTutup();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  }

  const tahunPilihan = Array.from(
    { length: 15 },
    (_, i) => new Date().getFullYear() - i,
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      onClick={onTutup}
    >
      <div
        className="w-full max-w-lg rounded-lg bg-white"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200 p-4">
          <h2 className="font-semibold text-slate-800">Unggah laporan</h2>
          <button
            onClick={onTutup}
            className="p-1 text-slate-500 hover:text-slate-700"
          >
            <X size={18} />
          </button>
        </div>

        <div className="space-y-4 p-4">
          <div>
            <input
              ref={fileInput}
              type="file"
              accept="application/pdf"
              onChange={(e) => pilihBerkas(e.target.files?.[0])}
              className="hidden"
            />

            {file ? (
              <div className="flex items-center gap-3 rounded-md border border-slate-200 px-3 py-3">
                <FileText size={20} className="shrink-0 text-brand-600" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-slate-800">
                    {file.name}
                  </p>
                  <p className="text-xs text-slate-500">
                    {formatUkuran(file.size)}
                  </p>
                </div>
                <button
                  onClick={() => setFile(null)}
                  className="text-slate-400 hover:text-red-600"
                >
                  <X size={16} />
                </button>
              </div>
            ) : (
              <button
                onClick={() => fileInput.current?.click()}
                className="flex w-full flex-col items-center gap-2 rounded-md border border-dashed border-slate-300 py-8 text-slate-500 hover:border-brand-500 hover:text-brand-600"
              >
                <Upload size={22} />
                <span className="text-sm">Pilih berkas PDF</span>
                <span className="text-xs text-slate-400">Maksimal 25 MB</span>
              </button>
            )}
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Judul
            </label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Laporan Tahunan 2025"
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Kategori
              </label>
              <select
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as DocumentCategory)
                }
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500"
              >
                {Object.entries(LABEL_KATEGORI).map(([nilai, label]) => (
                  <option key={nilai} value={nilai}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Tahun
              </label>
              <select
                value={year}
                onChange={(e) => setYear(Number(e.target.value))}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500"
              >
                {tahunPilihan.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-2 border-t border-slate-200 p-4">
          <button
            onClick={() => simpan("DRAFT")}
            disabled={createDoc.isPending || !file || !title}
            className="rounded-md border border-slate-300 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            Simpan sebagai draf
          </button>
          <button
            onClick={() => simpan("PUBLISHED")}
            disabled={createDoc.isPending || !file || !title}
            className="rounded-md bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50"
          >
            {createDoc.isPending ? "Mengunggah..." : "Terbitkan"}
          </button>
        </div>
      </div>
      //{" "}
    </div>
  );
}
