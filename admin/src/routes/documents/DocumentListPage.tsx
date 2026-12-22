import { SelectControl } from "@/components/ui/SelectControl";
import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  BarChart3,
  ChevronDown,
  FileArchive,
  FileText,
  FilterX,
  Pencil,
  RotateCcw,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import {
  useDocuments,
  useCreateDocument,
  useUpdateDocument,
  useDeleteDocument,
  useDocumentCategories,
  formatUkuran,
  type DocumentCategory,
  type DocumentItem,
  useDocumentDownloadStats,
} from "@/features/documents/useDocuments";
import { getApiErrorMessage } from "@/lib/api";
import { toast } from "sonner";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import s from "./DocumentListPage.module.css";
import { DocumentCategoryManagementPanel } from "./DocumentCategoryManagementPanel";
import { FeaturedImagePicker } from "@/components/media/FeaturedImagePicker";
import type { Media } from "@/features/posts/usePosts";

type StatusFilter = "ALL" | "PUBLISHED" | "DRAFT";
type Section = "DOCUMENTS" | "CATEGORIES";

const JUMLAH = new Intl.NumberFormat("id-ID");

export function DocumentListPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const section: Section =
    searchParams.get("tab") === "kategori" ? "CATEGORIES" : "DOCUMENTS";
  const {
    data: documents,
    isLoading,
    isError,
    error,
    refetch,
  } = useDocuments();
  const { data: categories } = useDocumentCategories();
  const [bukaForm, setBukaForm] = useState(false);
  const [search, setSearch] = useState("");
  const [kategori, setKategori] = useState("ALL");
  const [tahun, setTahun] = useState("ALL");
  const [status, setStatus] = useState<StatusFilter>("ALL");
  const [arsipDibuka, setArsipDibuka] = useState(false);

  const semuaDokumen = documents ?? [];
  const tahunTersedia = [...new Set(semuaDokumen.map((doc) => doc.year))].sort(
    (a, b) => b - a,
  );
  const tahunTerbaru = new Set(tahunTersedia.slice(0, 4));
  const tahunArsip = tahunTersedia.filter((nilai) => !tahunTerbaru.has(nilai));

  const dokumenTerfilter = useMemo(() => {
    const kataKunci = search.trim().toLocaleLowerCase("id-ID");

    return semuaDokumen.filter((doc) => {
      const cocokKataKunci =
        !kataKunci ||
        [doc.title, doc.filename, doc.category.name]
          .join(" ")
          .toLocaleLowerCase("id-ID")
          .includes(kataKunci);
      const cocokKategori = kategori === "ALL" || doc.categoryId === kategori;
      const cocokTahun = tahun === "ALL" || doc.year === Number(tahun);
      const cocokStatus = status === "ALL" || doc.status === status;

      return cocokKataKunci && cocokKategori && cocokTahun && cocokStatus;
    });
  }, [semuaDokumen, search, kategori, tahun, status]);

  const perTahun = dokumenTerfilter.reduce<Record<number, DocumentItem[]>>(
    (acc, doc) => {
      (acc[doc.year] ??= []).push(doc);
      return acc;
    },
    {},
  );
  const tahunUrut = Object.keys(perTahun)
    .map(Number)
    .sort((a, b) => b - a);
  const tahunUtamaTerfilter =
    tahun === "ALL"
      ? tahunUrut.filter((nilai) => tahunTerbaru.has(nilai))
      : tahunUrut;
  const tahunArsipTerfilter =
    tahun === "ALL"
      ? tahunUrut.filter((nilai) => !tahunTerbaru.has(nilai))
      : [];
  const jumlahLaporanArsip = tahunArsipTerfilter.reduce(
    (jumlah, nilai) => jumlah + perTahun[nilai].length,
    0,
  );
  const jumlahLaporanTerbaru = tahunUtamaTerfilter.reduce(
    (jumlah, nilai) => jumlah + perTahun[nilai].length,
    0,
  );
  const adaFilterAktif =
    Boolean(search.trim()) || kategori !== "ALL" || status !== "ALL";
  const arsipMemilikiHasil =
    tahun === "ALL" && adaFilterAktif && tahunArsipTerfilter.length > 0;

  useEffect(() => {
    setArsipDibuka(arsipMemilikiHasil);
  }, [arsipMemilikiHasil, search, kategori, status, tahun]);

  const jumlahTerbit = semuaDokumen.filter(
    (doc) => doc.status === "PUBLISHED",
  ).length;
  const jumlahDraf = semuaDokumen.filter(
    (doc) => doc.status === "DRAFT",
  ).length;
  const totalUnduhan = semuaDokumen.reduce(
    (total, doc) => total + doc.downloadCount,
    0,
  );
  function resetFilter() {
    setSearch("");
    setKategori("ALL");
    setTahun("ALL");
    setStatus("ALL");
    setArsipDibuka(false);
  }

  function renderKelompokTahun(nilaiTahun: number) {
    return (
      <section className={s.yearGroup} key={nilaiTahun}>
        <header className={s.yearHeader}>
          <h3>{nilaiTahun}</h3>
          <span>{perTahun[nilaiTahun].length} documents</span>
        </header>
        <ul className={s.documentList}>
          {perTahun[nilaiTahun].map((doc) => (
            <BarisDokumen
              key={doc.id}
              doc={doc}
              categories={categories ?? []}
            />
          ))}
        </ul>
      </section>
    );
  }

  function switchSection(next: Section) {
    if (next === "CATEGORIES") setBukaForm(false);
    const nextParams = new URLSearchParams(searchParams);
    if (next === "CATEGORIES") nextParams.set("tab", "kategori");
    else nextParams.delete("tab");
    setSearchParams(nextParams);
  }

  return (
    <main className={s.page} data-ui="reports">
      <div className={s.workspace}>
        <header className={s.header}>
          <div className={s.headerCopy}>
            <p className={s.eyebrow}>
              <FileArchive size={14} aria-hidden="true" />
              Public documents
            </p>
            <h1>Reports</h1>
            <p className={s.headerDescription}>
              {section === "DOCUMENTS"
                ? "Kelola laporan dan dokumen PDF yang tersedia di website."
                : "Atur kategori yang digunakan untuk mengelompokkan laporan."}
            </p>
          </div>
          {section === "DOCUMENTS" && (
            <button
              type="button"
              onClick={() => setBukaForm(true)}
              className={s.uploadButton}
            >
              <Upload size={16} aria-hidden="true" />
              Upload report
            </button>
          )}
          <span className={s.headerIndex} aria-hidden="true">
            01 / ARSIP
          </span>
        </header>

        <nav className={s.sectionTabs} aria-label="Report sections">
          <button
            type="button"
            aria-pressed={section === "DOCUMENTS"}
            className={s.sectionTab}
            onClick={() => switchSection("DOCUMENTS")}
          >
            Documents
            <span className={s.tabCount}>{semuaDokumen.length}</span>
          </button>
          <button
            type="button"
            aria-pressed={section === "CATEGORIES"}
            className={s.sectionTab}
            onClick={() => switchSection("CATEGORIES")}
          >
            Categories
            {categories && (
              <span className={s.tabCount}>{categories.length}</span>
            )}
          </button>
        </nav>

        {section === "CATEGORIES" ? (
          <section className={s.library}>
            <DocumentCategoryManagementPanel />
          </section>
        ) : (
          <>
            <section className={s.metrics} aria-label="Report overview">
              <Metric
                label="All documents"
                value={JUMLAH.format(semuaDokumen.length)}
              />
              <Metric
                label="Published"
                value={JUMLAH.format(jumlahTerbit)}
                tone="green"
              />
              <Metric
                label="Drafts"
                value={JUMLAH.format(jumlahDraf)}
                tone="amber"
              />
              <Metric
                label="Total downloads"
                value={JUMLAH.format(totalUnduhan)}
                tone="blue"
              />
            </section>

            <section
              className={s.library}
              aria-labelledby="report-list-heading"
            >
              <div className={s.libraryHeader}>
                <div>
                  <p className={s.sectionEyebrow}>Company archive</p>
                  <h2 id="report-list-heading">Reports</h2>
                  <p className={s.libraryDescription}>
                    {isLoading
                      ? "Memuat daftar dokumen..."
                      : tahunArsip.length > 0 && tahun === "ALL"
                        ? `${JUMLAH.format(jumlahLaporanTerbaru)} laporan di 4 tahun terbaru · ${JUMLAH.format(jumlahLaporanArsip)} laporan di arsip sebelumnya`
                        : adaFilterAktif || tahun !== "ALL"
                          ? `${JUMLAH.format(dokumenTerfilter.length)} laporan cocok dengan filter`
                          : `${JUMLAH.format(dokumenTerfilter.length)} dari ${JUMLAH.format(semuaDokumen.length)} laporan`}
                  </p>
                </div>
                <span className={s.libraryMark} aria-hidden="true">
                  GR / PDF
                </span>
              </div>

              <div className={s.toolbar}>
                <label className={s.searchField}>
                  <Search size={16} aria-hidden="true" />
                  <span className={s.srOnly}>Search reports</span>
                  <input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search by title or filename"
                    type="search"
                  />
                </label>

                <label className={s.filterField}>
                  <span className={s.srOnly}>Filter by category</span>
                  <SelectControl
                    value={kategori}
                    onChange={(event) => setKategori(event.target.value)}
                  >
                    <option value="ALL">All categories</option>
                    {categories?.map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.name}
                      </option>
                    ))}
                  </SelectControl>
                </label>

                <label className={s.filterField}>
                  <span className={s.srOnly}>Filter by year</span>
                  <SelectControl
                    value={tahun}
                    onChange={(event) => {
                      setTahun(event.target.value);
                      if (event.target.value === "ALL") setArsipDibuka(false);
                    }}
                  >
                    <option value="ALL">All years</option>
                    {tahunTersedia.map((nilai) => (
                      <option key={nilai} value={nilai}>
                        {nilai}
                      </option>
                    ))}
                  </SelectControl>
                </label>

                <div
                  className={s.statusFilters}
                  role="group"
                  aria-label="Filter by status"
                >
                  {(
                    [
                      ["ALL", "All"],
                      ["PUBLISHED", "Published"],
                      ["DRAFT", "Drafts"],
                    ] as const
                  ).map(([value, label]) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setStatus(value)}
                      aria-pressed={status === value}
                      className={
                        status === value ? s.statusFilterActive : s.statusFilter
                      }
                    >
                      {label}
                      {value === "ALL" && <span>{semuaDokumen.length}</span>}
                      {value === "PUBLISHED" && <span>{jumlahTerbit}</span>}
                      {value === "DRAFT" && <span>{jumlahDraf}</span>}
                    </button>
                  ))}
                </div>
              </div>

              <div className={s.listBody}>
                {isLoading && (
                  <div
                    className={s.stateMessage}
                    role="status"
                    aria-live="polite"
                  >
                    <span className={s.loadingMark} aria-hidden="true" />
                    <p>Loading report archive...</p>
                  </div>
                )}

                {isError && (
                  <div className={s.stateMessage} role="alert">
                    <p>{getApiErrorMessage(error)}</p>
                    <button
                      type="button"
                      onClick={() => void refetch()}
                      className={s.inlineAction}
                    >
                      <RotateCcw size={14} aria-hidden="true" />
                      Retry
                    </button>
                  </div>
                )}

                {!isLoading && !isError && semuaDokumen.length === 0 && (
                  <div className={s.emptyState}>
                    <span className={s.emptyIcon}>
                      <FileArchive size={22} aria-hidden="true" />
                    </span>
                    <h3>No reports yet</h3>
                    <p>
                      Unggah dokumen PDF pertama agar bisa dikelola dan
                      ditampilkan di website.
                    </p>
                    <button
                      type="button"
                      onClick={() => setBukaForm(true)}
                      className={s.emptyAction}
                    >
                      <Upload size={15} aria-hidden="true" />
                      Upload report
                    </button>
                  </div>
                )}

                {!isLoading &&
                  !isError &&
                  semuaDokumen.length > 0 &&
                  dokumenTerfilter.length === 0 && (
                    <div className={s.emptyState}>
                      <span className={s.emptyIcon}>
                        <Search size={21} aria-hidden="true" />
                      </span>
                      <h3>No matching reports</h3>
                      <p>Coba ubah kata kunci atau filter yang dipilih.</p>
                      <button
                        type="button"
                        onClick={resetFilter}
                        className={s.inlineAction}
                      >
                        <FilterX size={15} aria-hidden="true" />
                        Clear all filters
                      </button>
                    </div>
                  )}

                {!isLoading &&
                  !isError &&
                  tahunUtamaTerfilter.map(renderKelompokTahun)}

                {!isLoading && !isError && tahunArsipTerfilter.length > 0 && (
                  <details
                    className={s.archiveGroup}
                    open={arsipDibuka}
                    onToggle={(event) =>
                      setArsipDibuka(event.currentTarget.open)
                    }
                  >
                    <summary className={s.archiveSummary}>
                      <span className={s.archiveSummaryText}>
                        <strong>Older archive</strong>
                        <span>
                          {JUMLAH.format(jumlahLaporanArsip)} laporan ·{" "}
                          {tahunArsip.length} tahun
                        </span>
                      </span>
                      <ChevronDown
                        size={17}
                        aria-hidden="true"
                        className={s.archiveChevron}
                      />
                    </summary>
                    <div className={s.archiveContent}>
                      {tahunArsipTerfilter.map(renderKelompokTahun)}
                    </div>
                  </details>
                )}
              </div>
            </section>
          </>
        )}
      </div>

      {bukaForm && section === "DOCUMENTS" && (
        <FormUnggah
          categories={categories ?? []}
          onTutup={() => setBukaForm(false)}
        />
      )}
    </main>
  );
}

function Metric({
  label,
  value,
  tone = "neutral",
}: {
  label: string;
  value: string;
  tone?: "neutral" | "green" | "amber" | "blue";
}) {
  const toneClass = {
    neutral: s.metricNeutral,
    green: s.metricGreen,
    amber: s.metricAmber,
    blue: s.metricBlue,
  }[tone];

  return (
    <div className={s.metric}>
      <span className={`${s.metricMark} ${toneClass}`} aria-hidden="true" />
      <span className={s.metricLabel}>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function BarisDokumen({
  doc,
  categories,
}: {
  doc: DocumentItem;
  categories: DocumentCategory[];
}) {
  const updateDoc = useUpdateDocument(doc.id);
  const deleteDoc = useDeleteDocument();
  const confirm = useConfirm();
  const [lihatStatistik, setLihatStatistik] = useState(false);
  const [dialogEdit, setDialogEdit] = useState(false);
  const {
    data: statistik,
    isLoading: memuatStatistik,
    isError: statistikError,
    refetch: ulangStatistik,
  } = useDocumentDownloadStats(doc.id, lihatStatistik);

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
      judul: "Delete document",
      pesan: `"${doc.title}" akan dihapus permanen beserta berkas PDF-nya.`,
      teksSetuju: "Delete",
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

  const nilaiMaksimum = Math.max(
    ...(statistik ?? []).map((item) => item.count),
    1,
  );

  return (
    <li className={s.documentItem}>
      <div className={s.documentRow}>
        <span className={s.documentIcon}>
          <FileText size={19} aria-hidden="true" />
        </span>
        <div className={s.documentInfo}>
          <h4 title={doc.title}>{doc.title}</h4>
          <div className={s.documentMeta}>
            <span>{doc.category.name}</span>
            <span>{doc.filename}</span>
            <span>PDF · {formatUkuran(doc.size)}</span>
            <span>{JUMLAH.format(doc.downloadCount)} downloads</span>
          </div>
        </div>
        <div className={s.documentActions}>
          <label className={s.srOnly} htmlFor={`status-${doc.id}`}>
            Status for {doc.title}
          </label>
          <SelectControl
            id={`status-${doc.id}`}
            value={doc.status}
            onChange={(event) =>
              ubahStatus(event.target.value as "DRAFT" | "PUBLISHED")
            }
            disabled={updateDoc.isPending}
            className={`${s.statusSelect} ${doc.status === "PUBLISHED" ? s.statusSelectPublished : s.statusSelectDraft}`}
          >
            <option value="DRAFT">Draft</option>
            <option value="PUBLISHED">Published</option>
          </SelectControl>
          <button
            type="button"
            onClick={() => setDialogEdit(true)}
            className={s.categoryButton}
            aria-label={`Edit report ${doc.title}`}
            title="Edit report"
          >
            <Pencil size={15} aria-hidden="true" />
            <span>Edit</span>
          </button>
          <button
            type="button"
            onClick={() => setLihatStatistik((value) => !value)}
            aria-expanded={lihatStatistik}
            className={s.statsButton}
            title="View download stats"
          >
            <BarChart3 size={15} aria-hidden="true" />
            <span>Stats</span>
          </button>
          <button
            type="button"
            onClick={hapus}
            disabled={deleteDoc.isPending}
            className={s.deleteButton}
            aria-label={`Delete ${doc.title}`}
            title="Delete report"
          >
            <Trash2 size={16} aria-hidden="true" />
          </button>
        </div>
      </div>

      {lihatStatistik && (
        <div className={s.statsPanel}>
          <div className={s.statsHeading}>
            <div>
              <span className={s.sectionEyebrow}>Document activity</span>
              <h5>Downloads by month</h5>
            </div>
            <span className={s.statsTotal}>
              {JUMLAH.format(doc.downloadCount)} total downloads
            </span>
          </div>

          {memuatStatistik && (
            <p className={s.statsMessage} role="status">
              Loading stats...
            </p>
          )}
          {statistikError && (
            <div className={s.statsMessage} role="alert">
              <span>Statistik belum dapat dimuat.</span>
              <button
                type="button"
                onClick={() => void ulangStatistik()}
                className={s.inlineAction}
              >
                Retry
              </button>
            </div>
          )}
          {!memuatStatistik && !statistikError && statistik?.length === 0 && (
            <p className={s.statsMessage}>
              Belum ada unduhan yang tercatat per bulan.
            </p>
          )}
          {!memuatStatistik &&
            !statistikError &&
            statistik &&
            statistik.length > 0 && (
              <div
                className={s.chart}
                role="img"
                aria-label={`Download stats for ${doc.title}`}
              >
                {statistik.map((item) => (
                  <div key={item.month} className={s.chartColumn}>
                    <span className={s.chartValue}>
                      {JUMLAH.format(item.count)}
                    </span>
                    <div className={s.chartTrack}>
                      <span
                        className={s.chartBar}
                        style={{
                          height: `${item.count === 0 ? 3 : Math.max((item.count / nilaiMaksimum) * 100, 8)}%`,
                        }}
                      />
                    </div>
                    <span className={s.chartLabel}>{item.month}</span>
                  </div>
                ))}
              </div>
            )}
        </div>
      )}

      {dialogEdit ? (
        <FormEditDokumen
          doc={doc}
          categories={categories}
          onTutup={() => setDialogEdit(false)}
        />
      ) : null}
    </li>
  );
}

function FormEditDokumen({
  doc,
  categories,
  onTutup,
}: {
  doc: DocumentItem;
  categories: DocumentCategory[];
  onTutup: () => void;
}) {
  const updateDoc = useUpdateDocument(doc.id);
  const fileInput = useRef<HTMLInputElement>(null);
  const [title, setTitle] = useState(doc.title);
  const [filename, setFilename] = useState(doc.filename);
  const [categoryId, setCategoryId] = useState(doc.categoryId);
  const [year, setYear] = useState(String(doc.year));
  const [coverImage, setCoverImage] = useState<Media | null>(doc.coverImage);
  const [file, setFile] = useState<File | null>(null);

  function pilihBerkas(berkas: File | undefined) {
    if (!berkas) return;
    setFile(berkas);
    setFilename(berkas.name);
  }

  function batalGantiBerkas() {
    setFile(null);
    setFilename(doc.filename);
    if (fileInput.current) fileInput.current.value = "";
  }

  async function simpan() {
    const tahun = Number(year);
    if (title.trim().length < 3) {
      toast.error("Judul laporan minimal 3 karakter");
      return;
    }
    if (!filename.trim()) {
      toast.error("Nama berkas PDF wajib diisi");
      return;
    }
    if (!Number.isInteger(tahun) || tahun < 2000 || tahun > 2100) {
      toast.error("Tahun laporan harus antara 2000 dan 2100");
      return;
    }

    try {
      await updateDoc.mutateAsync({
        title: title.trim(),
        filename: filename.trim(),
        categoryId,
        coverImageId: coverImage?.id ?? null,
        year: tahun,
        file: file ?? undefined,
      });
      toast.success("Laporan berhasil diperbarui");
      onTutup();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  }

  const yearNumber = Number(year);
  const adaPerubahan =
    title.trim() !== doc.title ||
    filename.trim() !== doc.filename ||
    categoryId !== doc.categoryId ||
    coverImage?.id !== doc.coverImage?.id ||
    yearNumber !== doc.year ||
    file !== null;
  const valid =
    title.trim().length >= 3 &&
    filename.trim().length > 0 &&
    Number.isInteger(yearNumber) &&
    yearNumber >= 2000 &&
    yearNumber <= 2100 &&
    categoryId.length > 0;

  return (
    <div
      className={s.modalBackdrop}
      onClick={() => {
        if (!updateDoc.isPending) onTutup();
      }}
    >
      <section
        className={s.uploadDialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`edit-report-heading-${doc.id}`}
        onClick={(event) => event.stopPropagation()}
      >
        <header className={s.dialogHeader}>
          <div>
            <p className={s.sectionEyebrow}>Company archive</p>
            <h2 id={`edit-report-heading-${doc.id}`}>Edit report</h2>
          </div>
          <button
            type="button"
            onClick={onTutup}
            className={s.closeButton}
            aria-label="Close dialog"
            disabled={updateDoc.isPending}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </header>

        <div className={s.dialogBody}>
          <label className={s.formField} htmlFor={`edit-report-title-${doc.id}`}>
            <span className={s.dialogLabel}>Report title</span>
            <input
              id={`edit-report-title-${doc.id}`}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              className={s.textInput}
              maxLength={200}
              autoComplete="off"
            />
          </label>

          <label className={s.formField} htmlFor={`edit-report-filename-${doc.id}`}>
            <span className={s.dialogLabel}>PDF filename for downloads</span>
            <input
              id={`edit-report-filename-${doc.id}`}
              value={filename}
              onChange={(event) => setFilename(event.target.value)}
              className={s.textInput}
              maxLength={255}
              autoComplete="off"
            />
            <span className={s.statsMessage}>
              The report title and downloaded PDF filename are separate.
            </span>
          </label>

          <div className={s.formGrid}>
            <label className={s.formField} htmlFor={`edit-report-category-${doc.id}`}>
              <span className={s.dialogLabel}>Category</span>
              <SelectControl
                id={`edit-report-category-${doc.id}`}
                className={s.textInput}
                menuZIndex={10060}
                value={categoryId}
                onChange={(event) => setCategoryId(event.target.value)}
                disabled={categories.length === 0}
              >
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </SelectControl>
            </label>

            <label className={s.formField} htmlFor={`edit-report-year-${doc.id}`}>
              <span className={s.dialogLabel}>Report year</span>
              <input
                id={`edit-report-year-${doc.id}`}
                type="number"
                min={2000}
                max={2100}
                step={1}
                value={year}
                onChange={(event) => setYear(event.target.value)}
                className={s.textInput}
              />
            </label>
          </div>

          <div className={s.uploadField}>
            <span className={s.dialogLabel}>Cover image (optional)</span>
            <span className={s.statsMessage}>
              Shown on the public report cards. Choose an image from Media Library or upload one.
            </span>
            <FeaturedImagePicker value={coverImage} onChange={setCoverImage} />
          </div>

          <div className={s.uploadField}>
            <span className={s.dialogLabel}>Current PDF</span>
            <div className={s.selectedFile}>
              <span className={s.selectedFileIcon}>
                <FileText size={18} aria-hidden="true" />
              </span>
              <div className={s.selectedFileCopy}>
                <strong title={doc.filename}>{doc.filename}</strong>
                <span>PDF · {formatUkuran(doc.size)}</span>
              </div>
            </div>
          </div>

          <div className={s.uploadField}>
            <span className={s.dialogLabel}>Replace PDF (optional)</span>
            <input
              ref={fileInput}
              type="file"
              accept="application/pdf,.pdf"
              onChange={(event) => pilihBerkas(event.target.files?.[0])}
              className={s.fileInput}
              aria-label="Choose replacement PDF"
            />
            {file ? (
              <div className={s.selectedFile}>
                <span className={s.selectedFileIcon}>
                  <FileText size={18} aria-hidden="true" />
                </span>
                <div className={s.selectedFileCopy}>
                  <strong title={file.name}>{file.name}</strong>
                  <span>Replacement · PDF · {formatUkuran(file.size)}</span>
                </div>
                <button
                  type="button"
                  onClick={batalGantiBerkas}
                  className={s.removeFileButton}
                  aria-label="Remove replacement PDF"
                >
                  <X size={16} aria-hidden="true" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInput.current?.click()}
                className={s.uploadZone}
              >
                <span className={s.uploadZoneIcon}>
                  <Upload size={18} aria-hidden="true" />
                </span>
                <strong>Choose replacement PDF</strong>
                <span>PDF only · Maximum 25 MB · Current PDF stays if unchanged</span>
              </button>
            )}
          </div>
        </div>

        <footer className={s.dialogFooter}>
          <button
            type="button"
            onClick={onTutup}
            className={s.cancelButton}
            disabled={updateDoc.isPending}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => void simpan()}
            disabled={updateDoc.isPending || !valid || !adaPerubahan}
            className={s.publishButton}
          >
            {updateDoc.isPending ? "Saving..." : "Save changes"}
          </button>
        </footer>
      </section>
    </div>
  );
}

function FormUnggah({
  onTutup,
  categories,
}: {
  onTutup: () => void;
  categories: DocumentCategory[];
}) {
  const createDoc = useCreateDocument();
  const fileInput = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [year, setYear] = useState(new Date().getFullYear());
  const [coverImage, setCoverImage] = useState<Media | null>(null);

  useEffect(() => {
    if (categories.length === 0) {
      setCategoryId("");
      return;
    }
    if (categories.some((category) => category.id === categoryId)) return;
    setCategoryId(
      (
        categories.find(
          (category) => category.id === "20000000-0000-4000-8000-000000000001",
        ) ?? categories[0]
      ).id,
    );
  }, [categories, categoryId]);

  function pilihBerkas(f: File | undefined) {
    if (!f) return;
    setFile(f);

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
      if (!categoryId) {
        toast.error("Tambahkan kategori laporan terlebih dahulu");
        return;
      }
      await createDoc.mutateAsync({
        file,
        title,
        categoryId,
        coverImageId: coverImage?.id,
        year,
        status,
      });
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
    <div className={s.modalBackdrop} onClick={onTutup}>
      <section
        className={s.uploadDialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby="upload-report-heading"
        onClick={(event) => event.stopPropagation()}
      >
        <header className={s.dialogHeader}>
          <div>
            <p className={s.sectionEyebrow}>Company archive</p>
            <h2 id="upload-report-heading">Upload report</h2>
          </div>
          <button
            type="button"
            onClick={onTutup}
            className={s.closeButton}
            aria-label="Close dialog"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </header>

        <div className={s.dialogBody}>
          <div className={s.uploadField}>
            <span className={s.dialogLabel}>PDF file</span>
            <input
              ref={fileInput}
              type="file"
              accept="application/pdf,.pdf"
              onChange={(event) => pilihBerkas(event.target.files?.[0])}
              className={s.fileInput}
              aria-label="Choose PDF file"
            />

            {file ? (
              <div className={s.selectedFile}>
                <span className={s.selectedFileIcon}>
                  <FileText size={18} aria-hidden="true" />
                </span>
                <div className={s.selectedFileCopy}>
                  <strong title={file.name}>{file.name}</strong>
                  <span>PDF · {formatUkuran(file.size)}</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setFile(null);
                    if (fileInput.current) fileInput.current.value = "";
                  }}
                  className={s.removeFileButton}
                  aria-label="Remove selected file"
                >
                  <X size={16} aria-hidden="true" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInput.current?.click()}
                className={s.uploadZone}
              >
                <span className={s.uploadZoneIcon}>
                  <Upload size={18} aria-hidden="true" />
                </span>
                <strong>Choose report file</strong>
                <span>Format PDF · Maksimal 25 MB</span>
              </button>
            )}
          </div>

          <label className={s.formField} htmlFor="report-title">
            <span className={s.dialogLabel}>Report title</span>
            <input
              id="report-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Contoh: Laporan Tahunan 2025"
              className={s.textInput}
              maxLength={160}
            />
          </label>

          <div className={s.formGrid}>
            <label className={s.formField} htmlFor="report-category">
              <span className={s.dialogLabel}>Category</span>
              <SelectControl
                id="report-category"
                menuZIndex={10060}
                value={categoryId}
                onChange={(event) => setCategoryId(event.target.value)}
                className={s.textInput}
                disabled={categories.length === 0}
              >
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </SelectControl>
            </label>
            <label className={s.formField} htmlFor="report-year">
              <span className={s.dialogLabel}>Report year</span>
              <SelectControl
                id="report-year"
                menuZIndex={10060}
                value={year}
                onChange={(event) => setYear(Number(event.target.value))}
                className={s.textInput}
              >
                {tahunPilihan.map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </SelectControl>
            </label>
          </div>

          <div className={s.uploadField}>
            <span className={s.dialogLabel}>Cover image (optional)</span>
            <span className={s.statsMessage}>
              Shown on the public report cards. Choose an image from Media Library or upload one.
            </span>
            <FeaturedImagePicker value={coverImage} onChange={setCoverImage} />
          </div>
        </div>

        <footer className={s.dialogFooter}>
          <button type="button" onClick={onTutup} className={s.cancelButton}>
            Cancel
          </button>
          <button
            type="button"
            onClick={() => void simpan("DRAFT")}
            disabled={
              createDoc.isPending || !file || !title.trim() || !categoryId
            }
            className={s.saveDraftButton}
          >
            Save draft
          </button>
          <button
            type="button"
            onClick={() => void simpan("PUBLISHED")}
            disabled={
              createDoc.isPending || !file || !title.trim() || !categoryId
            }
            className={s.publishButton}
          >
            {createDoc.isPending ? "Uploading..." : "Publish"}
          </button>
        </footer>
      </section>
    </div>
  );
}
