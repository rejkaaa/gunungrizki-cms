import { useMemo, useState, type ChangeEvent } from "react";
import {
  ArrowUpRight,
  Grid2x2,
  ImagePlus,
  Images,
  LoaderCircle,
  Pencil,
  Save,
  Search,
  Table2,
  X,
} from "lucide-react";
import styles from "./MediaPage.module.css";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { BulkUpload } from "@/features/media/BulkUpload";
import { MediaDetailPanel } from "@/features/media/MediaDetailPanel";
import { mediaUrl, useMediaList } from "@/features/media/useMedia";
import type { Media } from "@/features/posts/usePosts";
import { api, getApiErrorMessage } from "@/lib/api";

type ViewMode = "grid" | "table";
type InlineValues = {
  title: string;
  alt: string;
  caption: string;
  credit: string;
  tags: string;
};
type MediaListData = {
  data: Media[];
  meta: { page: number; limit: number; total: number; totalPages: number };
};

function inlineValues(media: Media): InlineValues {
  return {
    title: media.title ?? "",
    alt: media.alt ?? "",
    caption: media.caption ?? "",
    credit: media.credit ?? "",
    tags: media.tags?.join(", ") ?? "",
  };
}

function parseTags(value: string) {
  return [...new Set(value.split(",").map((tag) => tag.trim()).filter(Boolean))];
}

function isDirty(media: Media, values: InlineValues) {
  const original = inlineValues(media);
  return (
    values.title !== original.title ||
    values.alt !== original.alt ||
    values.caption !== original.caption ||
    values.credit !== original.credit ||
    JSON.stringify(parseTags(values.tags)) !== JSON.stringify(media.tags ?? [])
  );
}

function formatBytes(size?: number) {
  if (size == null) return "—";
  return size < 1024 * 1024
    ? `${(size / 1024).toFixed(0)} KB`
    : `${(size / 1024 / 1024).toFixed(1)} MB`;
}

export function MediaPage() {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [viewMode, setViewMode] = useState<ViewMode>("grid");
  const [selectedMedia, setSelectedMedia] = useState<Media | null>(null);
  const [isInlineEditing, setIsInlineEditing] = useState(false);
  const [inlineDrafts, setInlineDrafts] = useState<Record<string, InlineValues>>({});
  const [isSavingInline, setIsSavingInline] = useState(false);
  const queryClient = useQueryClient();
  const { data, isLoading, isError, refetch } = useMediaList(page, search);
  const visibleMedia = data?.data ?? [];
  const queryKey = ["media", page, search] as const;
  const dirtyRows = useMemo(
    () => visibleMedia.filter((media) => {
      const values = inlineDrafts[media.id];
      return Boolean(values && isDirty(media, values));
    }),
    [visibleMedia, inlineDrafts],
  );

  async function refreshSelected() {
    await queryClient.invalidateQueries({ queryKey: ["media"] });
    if (!selectedMedia) return;
    try {
      const response = await api.get(`/media/${selectedMedia.id}`);
      setSelectedMedia(response.data as Media);
    } catch {
      setSelectedMedia(null);
    }
  }

  function startInlineEditing() {
    setSelectedMedia(null);
    setInlineDrafts(Object.fromEntries(visibleMedia.map((media) => [media.id, inlineValues(media)])));
    setIsInlineEditing(true);
  }

  function cancelInlineEditing() {
    setInlineDrafts({});
    setIsInlineEditing(false);
  }

  function updateInlineValue(id: string, field: keyof InlineValues, value: string) {
    setInlineDrafts((current) => ({
      ...current,
      [id]: { ...current[id], [field]: value },
    }));
  }

  async function saveInlineChanges() {
    if (!data || dirtyRows.length === 0) return;
    const changes = dirtyRows.flatMap((media) => {
      const values = inlineDrafts[media.id];
      return values ? [{ media, values }] : [];
    });
    if (changes.length === 0) return;
    setIsSavingInline(true);
    const results = await Promise.allSettled(
      changes.map(async ({ media, values }) => {
        const response = await api.patch(`/media/${media.id}`, {
          title: values.title,
          alt: values.alt,
          caption: values.caption,
          credit: values.credit,
          tags: parseTags(values.tags),
        });
        return response.data as Media;
      }),
    );

    const saved = new Map<string, Media>();
    let failed = 0;
    let firstError: unknown;
    results.forEach((result, index) => {
      if (result.status === "fulfilled") {
        saved.set(changes[index].media.id, result.value);
      } else {
        failed += 1;
        firstError ??= result.reason;
      }
    });

    if (saved.size > 0) {
      queryClient.setQueryData<MediaListData>(queryKey, (current) =>
        current
          ? { ...current, data: current.data.map((media) => saved.get(media.id) ?? media) }
          : current,
      );
    }

    if (failed > 0) {
      toast.error(
        `${saved.size} aset tersimpan; ${failed} gagal disimpan. Baris yang gagal tetap dalam mode edit. ${getApiErrorMessage(firstError)}`,
      );
    } else {
      toast.success(`${saved.size} aset berhasil diperbarui`);
      setInlineDrafts({});
      setIsInlineEditing(false);
      await queryClient.invalidateQueries({ queryKey: ["media"] });
    }
    setIsSavingInline(false);
  }

  function renderInlineField(
    media: Media,
    field: keyof InlineValues,
    label: string,
    multiline = false,
  ) {
    const values = inlineDrafts[media.id] ?? inlineValues(media);
    const common = {
      value: values[field],
      onChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
        updateInlineValue(media.id, field, event.target.value),
      "aria-label": `${label} untuk ${media.filename}`,
      className: `${styles.editableInput} ${multiline ? styles.multilineInput : ""}`,
    };
    return multiline ? (
      <textarea {...common} maxLength={field === "caption" ? 2000 : 200} />
    ) : (
      <input {...common} maxLength={field === "title" || field === "alt" || field === "credit" ? 200 : 2000} />
    );
  }

  return (
    <div className={styles.page} data-ui="asset-library">
      <main className={styles.workspace} aria-busy={isLoading}>
        <header className={styles.header}>
          <div className={styles.headerCopy}>
            <p className={styles.eyebrow}><span className={styles.eyebrowMark} /> SHARED LIBRARY <span className={styles.eyebrowDivider}>/</span> BPR GUNUNG RIZKI</p>
            <h1>Media Library</h1>
            <p className={styles.headerDescription}>Temukan, unggah, dan rapikan gambar yang digunakan di konten.</p>
          </div>
          <div className={styles.assetCount} aria-live="polite">
            <span className={styles.assetCountIcon}><Images size={19} aria-hidden="true" /></span>
            <span className={styles.assetCountText}>
              <strong>{data ? data.meta.total : "—"}</strong>
              <span>assets stored</span>
            </span>
          </div>
          <span className={styles.headerAccent} aria-hidden="true" />
        </header>

        {!isInlineEditing && (
          <section className={styles.uploadPanel} aria-labelledby="upload-heading">
            <div className={styles.uploadHeading}>
              <span className={styles.uploadIcon}><ImagePlus size={17} aria-hidden="true" /></span>
              <div>
                <h2 id="upload-heading">Upload assets</h2>
                <p>Tambahkan gambar ke pustaka media.</p>
              </div>
            </div>
            <BulkUpload />
          </section>
        )}

        <section className={styles.libraryPanel} aria-labelledby="library-heading">
          <div className={styles.libraryHeading}>
            <div>
              <p className={styles.sectionKicker}>MEDIA</p>
              <h2 id="library-heading">All assets</h2>
            </div>
            <span className={styles.libraryHint}>Pilih gambar untuk melihat detail dan penggunaannya</span>
          </div>

          <div className={styles.toolbar}>
            <div className={`${styles.searchField} ${isInlineEditing ? styles.searchDisabled : ""}`}>
              <Search size={17} aria-hidden="true" />
              <input
                value={search}
                onChange={(event) => { setSearch(event.target.value); setPage(1); }}
                placeholder="Search by title, filename, alt text, or tag"
                aria-label="Search media assets"
                disabled={isInlineEditing}
              />
              {search && !isInlineEditing && (
                <button type="button" onClick={() => { setSearch(""); setPage(1); }} aria-label="Clear search" className={styles.clearSearch}>
                  <X size={15} aria-hidden="true" />
                </button>
              )}
            </div>
            <div className={styles.toolbarActions}>
              <span className={styles.resultCount} aria-live="polite">
                {data ? <><strong>{data.meta.total}</strong> assets</> : "Loading assets…"}
              </span>
              <div className={styles.viewToggle} role="group" aria-label="Asset library view">
                <button
                  type="button"
                  onClick={() => setViewMode("grid")}
                  disabled={isInlineEditing}
                  aria-pressed={viewMode === "grid"}
                  aria-label="Grid view"
                  className={viewMode === "grid" ? styles.viewButtonActive : styles.viewButton}
                ><Grid2x2 size={16} aria-hidden="true" /></button>
                <button
                  type="button"
                  onClick={() => setViewMode("table")}
                  disabled={isInlineEditing}
                  aria-pressed={viewMode === "table"}
                  aria-label="Table view"
                  className={viewMode === "table" ? styles.viewButtonActive : styles.viewButton}
                ><Table2 size={16} aria-hidden="true" /></button>
              </div>
            </div>
          </div>

          {isInlineEditing && (
            <div className={styles.editNotice} role="status">
              <Pencil size={15} aria-hidden="true" />
              <span>Mode edit aktif. Perubahan belum tersimpan sampai Anda menekan “Simpan perubahan”.</span>
            </div>
          )}

          {isLoading ? (
            <div className={styles.mediaGrid} aria-label="Loading media assets" aria-live="polite">
              {Array.from({ length: 12 }, (_, index) => <div key={index} className={styles.skeletonCard} />)}
            </div>
          ) : isError ? (
            <div className={styles.errorState} role="alert">
              <div>
                <h3>Unable to load assets</h3>
                <p>Periksa koneksi ke server, lalu coba muat ulang pustaka media.</p>
              </div>
              <button type="button" onClick={() => void refetch()} className={styles.secondaryButton}>Retry</button>
            </div>
          ) : visibleMedia.length === 0 ? (
            <div className={styles.emptyState}>
              <span className={styles.emptyIcon}><Images size={21} aria-hidden="true" /></span>
              <h3>{search ? "No matching results" : "Media library is empty"}</h3>
              <p>{search ? "Coba kata pencarian lain atau hapus pencarian untuk melihat semua aset." : "Unggah gambar di atas untuk mulai membangun pustaka media."}</p>
              {search && <button type="button" onClick={() => { setSearch(""); setPage(1); }} className={styles.textButton}>Clear search</button>}
            </div>
          ) : viewMode === "grid" ? (
            <div className={styles.mediaGrid} aria-label="Assets in library">
              {visibleMedia.map((media) => (
                <button
                  type="button"
                  key={media.id}
                  onClick={() => setSelectedMedia(media)}
                  className={styles.mediaCard}
                  aria-label={`Open asset details for ${media.title || media.filename}`}
                >
                  <span className={styles.imageFrame}>
                    <img src={mediaUrl(media, "medium")} alt={media.alt ?? ""} className={styles.mediaImage} loading="lazy" decoding="async" />
                    <span className={styles.openAsset}><ArrowUpRight size={16} aria-hidden="true" /></span>
                  </span>
                  <span className={styles.cardDetails}>
                    <span className={styles.cardTitle}>{media.title || media.filename}</span>
                    <span className={styles.cardFilename}>{media.filename}</span>
                    {media.tags?.length ? (
                      <span className={styles.tagList}>
                        {media.tags.slice(0, 2).map((tag) => <span key={tag} className={styles.tag}>{tag}</span>)}
                        {media.tags.length > 2 && <span className={styles.tagMore}>+{media.tags.length - 2}</span>}
                      </span>
                    ) : null}
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <div className={styles.tableViewport}>
              <table className={styles.mediaTable}>
                <thead>
                  <tr>
                    <th className={styles.assetColumn}>Asset</th>
                    <th className={styles.filenameColumn}>Filename</th>
                    <th className={styles.altColumn}>Alt text</th>
                    <th className={styles.captionColumn}>Caption</th>
                    <th className={styles.creditColumn}>Credit / source</th>
                    <th className={styles.tagColumn}>Tags</th>
                    <th className={styles.dimensionColumn}>Dimensions</th>
                    <th className={styles.sizeColumn}>Size</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleMedia.map((media) => {
                    const values = inlineDrafts[media.id] ?? inlineValues(media);
                    const changed = isInlineEditing && isDirty(media, values);
                    return (
                      <tr key={media.id} className={changed ? styles.changedRow : undefined}>
                        <td>
                          <div className={styles.tableAsset}>
                            <img src={mediaUrl(media, "thumb")} alt="" loading="lazy" />
                            {isInlineEditing ? (
                              <div className={styles.tableAssetText}>
                                {renderInlineField(media, "title", "Asset title")}
                                {changed && <span className={styles.unsavedLabel}>Unsaved</span>}
                              </div>
                            ) : (
                              <button type="button" onClick={() => setSelectedMedia(media)} className={styles.tableAssetButton}>
                                <span>{media.title || media.filename}</span>
                                <small>{media.uploadedBy?.name ?? "Asset library"}</small>
                              </button>
                            )}
                          </div>
                        </td>
                        <td className={styles.filenameCell} title={media.filename}>{media.filename}</td>
                        <td>{isInlineEditing ? renderInlineField(media, "alt", "Alt text", true) : <span className={styles.cellText}>{media.alt || <em>Not set</em>}</span>}</td>
                        <td>{isInlineEditing ? renderInlineField(media, "caption", "Caption", true) : <span className={styles.cellText}>{media.caption || <em>—</em>}</span>}</td>
                        <td>{isInlineEditing ? renderInlineField(media, "credit", "Credit or source") : <span className={styles.cellText}>{media.credit || <em>—</em>}</span>}</td>
                        <td>{isInlineEditing ? renderInlineField(media, "tags", "Asset tags") : <span className={styles.cellText}>{media.tags?.length ? media.tags.join(", ") : <em>—</em>}</span>}</td>
                        <td className={styles.numericCell}>{media.width && media.height ? `${media.width} × ${media.height}px` : "—"}</td>
                        <td className={styles.numericCell}>{formatBytes(media.size)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {data && (
            <footer className={styles.libraryFooter}>
              <span className={styles.pageSummary}>
                {isInlineEditing
                  ? `${dirtyRows.length} of ${visibleMedia.length} assets changed on this page`
                  : data.meta.total === 0
                    ? "0 assets"
                    : `${(page - 1) * 24 + 1}–${Math.min(page * 24, data.meta.total)} of ${data.meta.total} assets`}
              </span>
              <div className={styles.footerActions}>
                {viewMode === "table" && (
                  isInlineEditing ? (
                    <>
                      <button type="button" onClick={cancelInlineEditing} disabled={isSavingInline} className={styles.secondaryButton}>
                        <X size={15} aria-hidden="true" /> Cancel
                      </button>
                      <button type="button" onClick={saveInlineChanges} disabled={dirtyRows.length === 0 || isSavingInline} className={styles.primaryButton}>
                        {isSavingInline ? <LoaderCircle size={15} className={styles.spinner} /> : <Save size={15} aria-hidden="true" />}
                        Save changes
                      </button>
                    </>
                  ) : (
                    <button type="button" onClick={startInlineEditing} disabled={visibleMedia.length === 0} className={styles.secondaryButton}>
                      <Pencil size={15} aria-hidden="true" /> Edit all rows
                    </button>
                  )
                )}
                {!isInlineEditing && data.meta.totalPages > 1 && (
                  <div className={styles.pagination} aria-label="Asset pagination">
                    <button type="button" disabled={page <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))}>Previous</button>
                    <span>Page {page} of {data.meta.totalPages}</span>
                    <button type="button" disabled={page >= data.meta.totalPages} onClick={() => setPage((value) => Math.min(data.meta.totalPages, value + 1))}>Next</button>
                  </div>
                )}
              </div>
            </footer>
          )}
        </section>
      </main>

      {selectedMedia && (
        <MediaDetailPanel
          media={selectedMedia}
          onClose={() => setSelectedMedia(null)}
          onChanged={refreshSelected}
        />
      )}
    </div>
  );
}
