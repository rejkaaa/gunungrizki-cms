import { useMemo, useRef, useState } from "react";
import { ExternalLink, FileText, Search, Upload, X } from "lucide-react";
import { getApiErrorMessage } from "@/lib/api";
import {
  pagePdfAssetUrl,
  usePagePdfAssets,
  useUploadPagePdfAsset,
  type PagePdfAsset,
} from "@/features/pages/usePageAssets";

const MAX_PDF_SIZE = 25 * 1024 * 1024;
export type PdfOrientation = "portrait" | "landscape";

function formatBytes(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.ceil(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function PdfAssetDialog({
  onClose,
  onSelect,
}: {
  onClose: () => void;
  onSelect: (asset: PagePdfAsset, orientation: PdfOrientation) => void;
}) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [search, setSearch] = useState("");
  const [fileError, setFileError] = useState("");
  const [orientation, setOrientation] = useState<PdfOrientation>("portrait");
  const assets = usePagePdfAssets();
  const upload = useUploadPagePdfAsset();
  const filteredAssets = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("id-ID");
    return (assets.data ?? []).filter((asset) =>
      asset.filename.toLocaleLowerCase("id-ID").includes(query),
    );
  }, [assets.data, search]);

  async function handleUpload(file: File | undefined) {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".pdf")) {
      setFileError("Pilih berkas dengan ekstensi PDF.");
      return;
    }
    if (file.size > MAX_PDF_SIZE) {
      setFileError("Ukuran PDF maksimal 25 MB.");
      return;
    }

    setFileError("");
    try {
      const asset = await upload.mutateAsync(file);
      onSelect(asset, orientation);
    } catch (error) {
      setFileError(getApiErrorMessage(error));
    }
  }

  return (
    <div
      className="fixed inset-0 z-[10050] flex items-center justify-center bg-slate-950/55 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="article-pdf-dialog-title"
        className="flex max-h-[82vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl"
      >
        <header className="flex items-center gap-3 border-b border-slate-200 px-5 py-4">
          <span className="grid h-10 w-10 place-items-center rounded-lg bg-brand-50 text-brand-700">
            <FileText size={20} aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 id="article-pdf-dialog-title" className="font-semibold text-slate-900">
              Insert PDF document
            </h2>
            <p className="text-xs text-slate-500">
              Pilih PDF yang sudah diunggah atau tambahkan dokumen baru.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="rounded-md p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </header>

        <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 bg-slate-50 px-5 py-3">
          <label className="relative min-w-[12rem] flex-1">
            <Search
              size={16}
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <span className="sr-only">Search PDF documents</span>
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search document names"
              className="w-full rounded-md border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-brand-500"
            />
          </label>
          <input
            ref={fileInput}
            type="file"
            accept="application/pdf,.pdf"
            className="sr-only"
            aria-label="Upload PDF document"
            onChange={(event) => {
              void handleUpload(event.currentTarget.files?.[0]);
              event.currentTarget.value = "";
            }}
          />
          <button
            type="button"
            onClick={() => fileInput.current?.click()}
            disabled={upload.isPending}
            className="inline-flex items-center gap-2 rounded-md bg-brand-600 px-3 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:cursor-wait disabled:opacity-60"
          >
            <Upload size={16} aria-hidden="true" />
            {upload.isPending ? "Uploading…" : "Upload PDF"}
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 py-2.5">
            <span className="text-xs font-medium text-slate-600">Display orientation</span>
          <div className="inline-flex rounded-md border border-slate-200 bg-slate-50 p-0.5" role="group" aria-label="PDF orientation">
            {(["portrait", "landscape"] as const).map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={orientation === value}
                onClick={() => setOrientation(value)}
                className={`rounded px-3 py-1.5 text-xs font-medium transition-colors ${
                  orientation === value
                    ? "bg-white text-brand-700 shadow-sm"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                {value === "portrait" ? "Portrait · A4" : "Landscape · A4"}
              </button>
            ))}
          </div>
        </div>

        {fileError && (
          <p className="border-b border-red-100 bg-red-50 px-5 py-2 text-sm text-red-700" role="alert">
            {fileError}
          </p>
        )}
        {assets.error && (
          <p className="border-b border-red-100 bg-red-50 px-5 py-2 text-sm text-red-700" role="alert">
            Daftar PDF tidak dapat dimuat: {getApiErrorMessage(assets.error)}
          </p>
        )}

        <div className="min-h-32 flex-1 overflow-y-auto p-4">
          {assets.isPending ? (
            <p className="py-10 text-center text-sm text-slate-500" role="status">
              Loading PDFs…
            </p>
          ) : filteredAssets.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-500" role="status">
              {assets.data?.length
                ? "Tidak ada dokumen yang cocok dengan pencarian."
                : "Belum ada PDF. Unggah dokumen pertama untuk memulai."}
            </p>
          ) : (
            <ul className="space-y-2">
              {filteredAssets.map((asset) => (
                <li
                  key={asset.id}
                  className="flex items-center gap-3 rounded-lg border border-slate-200 p-3 transition-colors hover:border-brand-300 hover:bg-brand-50/40"
                >
                  <FileText size={20} aria-hidden="true" className="shrink-0 text-brand-700" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-slate-800">{asset.filename}</p>
                    <p className="text-xs text-slate-500">{formatBytes(asset.size)}</p>
                  </div>
                  <a
                    href={pagePdfAssetUrl(asset.id, "preview")}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex shrink-0 items-center gap-1 rounded px-2 py-1.5 text-xs text-slate-600 hover:bg-white hover:text-brand-700"
                  >
                    <ExternalLink size={14} aria-hidden="true" />
                    Pratinjau
                  </a>
                  <button
                    type="button"
                    onClick={() => onSelect(asset, orientation)}
                    className="shrink-0 rounded-md border border-brand-200 bg-white px-3 py-1.5 text-xs font-semibold text-brand-700 hover:bg-brand-100"
                  >
                    Sisipkan
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <footer className="border-t border-slate-200 px-5 py-3 text-xs text-slate-500">
          PDF maksimal 25 MB. Pilih orientasi sesuai bentuk halaman PDF; ukuran tidak dideteksi otomatis.
        </footer>
      </section>
    </div>
  );
}
