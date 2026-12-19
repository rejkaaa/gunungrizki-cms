import { SelectControl } from "@/components/ui/SelectControl";
import { useRef, useState } from "react";
import { ExternalLink, FileText, Upload } from "lucide-react";
import { getApiErrorMessage } from "@/lib/api";
import type { PageBlockProps, PageBuilderBlock } from "@/features/pages/page-layout";
import {
  pagePdfAssetUrl,
  usePagePdfAssets,
  useUploadPagePdfAsset,
} from "@/features/pages/usePageAssets";

const MAX_PDF_SIZE = 25 * 1024 * 1024;

function formatBytes(bytes: number) {
  if (bytes < 1024 * 1024) return Math.ceil(bytes / 1024) + " KB";
  return (bytes / (1024 * 1024)).toFixed(1) + " MB";
}

function stringProp(props: PageBlockProps, key: string) {
  const value = props[key];
  return typeof value === "string" ? value : "";
}

export function PagePdfInspector({
  block,
  onPropsChange,
}: {
  block: PageBuilderBlock;
  onPropsChange: (partial: PageBlockProps) => void;
}) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [fileError, setFileError] = useState("");
  const assets = usePagePdfAssets();
  const upload = useUploadPagePdfAsset();
  const assetId = stringProp(block.props, "assetId");
  const filename = stringProp(block.props, "filename");
  const selectedAsset = assets.data?.find((asset) => asset.id === assetId);

  const selectAsset = (id: string) => {
    const asset = assets.data?.find((item) => item.id === id);
    onPropsChange({
      assetId: asset?.id ?? "",
      filename: asset?.filename ?? "",
    });
  };

  const handleUpload = (file: File | undefined) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".pdf")) {
      upload.reset();
      setFileError("Pilih berkas dengan ekstensi PDF.");
      return;
    }
    if (file.size > MAX_PDF_SIZE) {
      upload.reset();
      setFileError("Ukuran PDF maksimal 25 MB.");
      return;
    }

    setFileError("");
    upload.mutate(file, {
      onSuccess: (asset) => {
        setFileError("");
        onPropsChange({ assetId: asset.id, filename: asset.filename });
      },
    });
  };

  return (
    <div className="page-builder-settings-content page-builder-settings-fields page-builder-pdf-inspector">
      <label>
        Judul tampilan
        <input
          value={stringProp(block.props, "title")}
          maxLength={180}
          onChange={(event) => onPropsChange({ title: event.target.value })}
          placeholder="Example: Information Security Policy"
        />
      </label>

      <fieldset className="page-builder-pdf-orient">
        <legend>Orientasi tampilan</legend>
        {(["portrait", "landscape"] as const).map((value) => (
          <button
            key={value}
            type="button"
            aria-pressed={
              (stringProp(block.props, "orientation") === "landscape"
                ? "landscape"
                : "portrait") === value
            }
            onClick={() => onPropsChange({ orientation: value })}
          >
            <span className={`page-builder-pdf-orient-icon is-${value}`} aria-hidden="true" />
            {value === "portrait" ? "Portrait · A4" : "Landscape · A4"}
          </button>
        ))}
      </fieldset>

      <label>
        Pilih PDF
        <SelectControl
          value={assetId}
          onChange={(event) => selectAsset(event.target.value)}
          disabled={assets.isPending || !assets.data?.length}
        >
          <option value="">
            {assets.isPending
              ? "Memuat daftar PDF…"
              : assets.data?.length
                ? "Pilih dokumen"
                : "Belum ada PDF"}
          </option>
          {assetId && !selectedAsset && (
            <option value={assetId}>{filename || "PDF terpilih"}</option>
          )}
          {assets.data?.map((asset) => (
            <option value={asset.id} key={asset.id}>
              {asset.filename}
            </option>
          ))}
        </SelectControl>
      </label>

      {assets.error && (
        <p className="page-builder-settings-note" role="alert">
          Daftar PDF tidak dapat dimuat: {getApiErrorMessage(assets.error)}
        </p>
      )}

      <input
        ref={fileInput}
        className="sr-only"
        type="file"
        accept="application/pdf,.pdf"
        aria-label="Upload PDF file"
        onChange={(event) => {
          handleUpload(event.currentTarget.files?.[0]);
          event.currentTarget.value = "";
        }}
      />
      <button
        type="button"
        className="page-builder-media-button"
        disabled={upload.isPending}
        onClick={() => fileInput.current?.click()}
      >
        <Upload size={15} />
        {upload.isPending ? "Mengunggah PDF…" : "Unggah PDF"}
      </button>
      <p className="page-builder-settings-note">
        PDF maksimal 25 MB. File akan tersedia untuk dipilih kembali di blok PDF lain.
      </p>

      {upload.error && (
        <p className="page-builder-settings-note" role="alert">
          Unggah gagal: {getApiErrorMessage(upload.error)}
        </p>
      )}
      {fileError && (
        <p className="page-builder-settings-note" role="alert">
          {fileError}
        </p>
      )}
      {!upload.error && !fileError && upload.isSuccess && (
        <p className="page-builder-settings-note" aria-live="polite">
          PDF berhasil diunggah dan dipilih.
        </p>
      )}

      {assetId && (
        <div className="page-builder-pdf-selected">
          <div className="page-builder-pdf-selected-file">
            <FileText size={17} aria-hidden="true" />
            <span>{selectedAsset?.filename ?? filename}</span>
          </div>
          {selectedAsset && (
            <small>{formatBytes(selectedAsset.size)}</small>
          )}
          <a
            href={pagePdfAssetUrl(assetId)}
            target="_blank"
            rel="noreferrer"
          >
            <ExternalLink size={14} aria-hidden="true" />
            Buka pratinjau
          </a>
        </div>
      )}
    </div>
  );
}
