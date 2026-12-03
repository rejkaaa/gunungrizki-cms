import { SelectControl } from "@/components/ui/SelectControl";
import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  ArrowRightLeft,
  BarChart3,
  ChevronDown,
  FileArchive,
  FileText,
  FilterX,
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

type StatusFilter = "ALL" | "PUBLISHED" | "DRAFT";
type Section = "DOCUMENTS" | "CATEGORIES";

const JUMLAH = new Intl.NumberFormat("id-ID");

export function DocumentListPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const section: Section = searchParams.get("tab") === "kategori" ? "CATEGORIES" : "DOCUMENTS";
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
  const jumlahDraf = semuaDokumen.filter((doc) => doc.status === "DRAFT").length;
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
          <span>{perTahun[nilaiTahun].length} dokumen</span>
        </header>
        <ul className={s.documentList}>
          {perTahun[nilaiTahun].map((doc) => (
            <BarisDokumen key={doc.id} doc={doc} categories={categories ?? []} />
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
              Pusat dokumen publik
            </p>
            <h1>Laporan</h1>
            <p className={s.headerDescription}>
              {section === "DOCUMENTS"
                ? "Kelola laporan dan dokumen PDF yang tersedia di website."
                : "Atur kategori yang digunakan untuk mengelompokkan laporan."}
            </p>
          </div>
          {section === "DOCUMENTS" && <button
            type="button"
            onClick={() => setBukaForm(true)}
            className={s.uploadButton}
          >
            <Upload size={16} aria-hidden="true" />
            Unggah laporan
          </button>}
          <span className={s.headerIndex} aria-hidden="true">01 / ARSIP</span>
        </header>

        <nav className={s.sectionTabs} aria-label="Bagian laporan">
          <button type="button" aria-pressed={section === "DOCUMENTS"} className={s.sectionTab} onClick={() => switchSection("DOCUMENTS")}>
            Dokumen
            <span className={s.tabCount}>{semuaDokumen.length}</span>
          </button>
          <button type="button" aria-pressed={section === "CATEGORIES"} className={s.sectionTab} onClick={() => switchSection("CATEGORIES")}>
            Kategori
            {categories && <span className={s.tabCount}>{categories.length}</span>}
          </button>
        </nav>

        {section === "CATEGORIES" ? (
          <section className={s.library}>
            <DocumentCategoryManagementPanel />
          </section>
        ) : <>
        <section className={s.metrics} aria-label="Ringkasan laporan">
          <Metric label="Semua dokumen" value={JUMLAH.format(semuaDokumen.length)} />
          <Metric label="Terbit" value={JUMLAH.format(jumlahTerbit)} tone="green" />
          <Metric label="Draf" value={JUMLAH.format(jumlahDraf)} tone="amber" />
          <Metric label="Total unduhan" value={JUMLAH.format(totalUnduhan)} tone="blue" />
        </section>

        <section className={s.library} aria-labelledby="report-list-heading">
          <div className={s.libraryHeader}>
            <div>
              <p className={s.sectionEyebrow}>Arsip perusahaan</p>
              <h2 id="report-list-heading">Daftar laporan</h2>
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
            <span className={s.libraryMark} aria-hidden="true">GR / PDF</span>
          </div>

          <div className={s.toolbar}>
            <label className={s.searchField}>
              <Search size={16} aria-hidden="true" />
              <span className={s.srOnly}>Cari laporan</span>
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Cari judul atau nama berkas"
                type="search"
              />
            </label>

            <label className={s.filterField}>
              <span className={s.srOnly}>Filter kategori</span>
              <SelectControl
                value={kategori}
                onChange={(event) =>
                  setKategori(event.target.value)
                }
              >
                <option value="ALL">Semua kategori</option>
                {categories?.map((category) => (
                  <option key={category.id} value={category.id}>{category.name}</option>
                ))}
              </SelectControl>
            </label>

            <label className={s.filterField}>
              <span className={s.srOnly}>Filter tahun</span>
              <SelectControl
                value={tahun}
                onChange={(event) => {
                  setTahun(event.target.value);
                  if (event.target.value === "ALL") setArsipDibuka(false);
                }}
              >
                <option value="ALL">Semua tahun</option>
                {tahunTersedia.map((nilai) => (
                  <option key={nilai} value={nilai}>{nilai}</option>
                ))}
              </SelectControl>
            </label>

            <div className={s.statusFilters} role="group" aria-label="Filter status">
              {([
                ["ALL", "Semua"],
                ["PUBLISHED", "Terbit"],
                ["DRAFT", "Draf"],
              ] as const).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setStatus(value)}
                  aria-pressed={status === value}
                  className={status === value ? s.statusFilterActive : s.statusFilter}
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
              <div className={s.stateMessage} role="status" aria-live="polite">
                <span className={s.loadingMark} aria-hidden="true" />
                <p>Memuat arsip laporan...</p>
              </div>
            )}

            {isError && (
              <div className={s.stateMessage} role="alert">
                <p>{getApiErrorMessage(error)}</p>
                <button type="button" onClick={() => void refetch()} className={s.inlineAction}>
                  <RotateCcw size={14} aria-hidden="true" />
                  Coba lagi
                </button>
              </div>
            )}

            {!isLoading && !isError && semuaDokumen.length === 0 && (
              <div className={s.emptyState}>
                <span className={s.emptyIcon}><FileArchive size={22} aria-hidden="true" /></span>
                <h3>Belum ada laporan</h3>
                <p>Unggah dokumen PDF pertama agar bisa dikelola dan ditampilkan di website.</p>
                <button type="button" onClick={() => setBukaForm(true)} className={s.emptyAction}>
                  <Upload size={15} aria-hidden="true" />
                  Unggah laporan
                </button>
              </div>
            )}

            {!isLoading && !isError && semuaDokumen.length > 0 && dokumenTerfilter.length === 0 && (
              <div className={s.emptyState}>
                <span className={s.emptyIcon}><Search size={21} aria-hidden="true" /></span>
                <h3>Tidak ada laporan yang cocok</h3>
                <p>Coba ubah kata kunci atau filter yang dipilih.</p>
                <button type="button" onClick={resetFilter} className={s.inlineAction}>
                  <FilterX size={15} aria-hidden="true" />
                  Hapus semua filter
                </button>
              </div>
            )}

            {!isLoading && !isError && tahunUtamaTerfilter.map(renderKelompokTahun)}

            {!isLoading && !isError && tahunArsipTerfilter.length > 0 && (
              <details
                className={s.archiveGroup}
                open={arsipDibuka}
                onToggle={(event) => setArsipDibuka(event.currentTarget.open)}
              >
                <summary className={s.archiveSummary}>
                  <span className={s.archiveSummaryText}>
                    <strong>Arsip sebelumnya</strong>
                    <span>
                      {JUMLAH.format(jumlahLaporanArsip)} laporan · {tahunArsip.length} tahun
                    </span>
                  </span>
                  <ChevronDown size={17} aria-hidden="true" className={s.archiveChevron} />
                </summary>
                <div className={s.archiveContent}>
                  {tahunArsipTerfilter.map(renderKelompokTahun)}
                </div>
              </details>
            )}
          </div>
        </section>
        </>}
      </div>

      {bukaForm && section === "DOCUMENTS" && <FormUnggah categories={categories ?? []} onTutup={() => setBukaForm(false)} />}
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

function BarisDokumen({ doc, categories }: { doc: DocumentItem; categories: DocumentCategory[] }) {
  const updateDoc = useUpdateDocument(doc.id);
  const deleteDoc = useDeleteDocument();
  const confirm = useConfirm();
  const [lihatStatistik, setLihatStatistik] = useState(false);
  const [dialogKategori, setDialogKategori] = useState(false);
  const [categoryId, setCategoryId] = useState(doc.categoryId);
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

  async function simpanKategori() {
    try {
      await updateDoc.mutateAsync({ categoryId });
      toast.success("Kategori laporan diperbarui");
      setDialogKategori(false);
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
    <li className={s.documentItem}>
      <div className={s.documentRow}>
        <span className={s.documentIcon}><FileText size={19} aria-hidden="true" /></span>
        <div className={s.documentInfo}>
          <h4 title={doc.title}>{doc.title}</h4>
          <div className={s.documentMeta}>
            <span>{doc.category.name}</span>
            <span>{doc.filename}</span>
            <span>PDF · {formatUkuran(doc.size)}</span>
            <span>{JUMLAH.format(doc.downloadCount)} unduhan</span>
          </div>
        </div>
        <div className={s.documentActions}>
          <label className={s.srOnly} htmlFor={`status-${doc.id}`}>Status {doc.title}</label>
          <SelectControl
            id={`status-${doc.id}`}
            value={doc.status}
            onChange={(event) => ubahStatus(event.target.value as "DRAFT" | "PUBLISHED")}
            disabled={updateDoc.isPending}
            className={`${s.statusSelect} ${doc.status === "PUBLISHED" ? s.statusSelectPublished : s.statusSelectDraft}`}
          >
            <option value="DRAFT">Draf</option>
            <option value="PUBLISHED">Terbit</option>
          </SelectControl>
          <button
            type="button"
            onClick={() => { setCategoryId(doc.categoryId); setDialogKategori(true); }}
            className={s.categoryButton}
            aria-label={`Ubah kategori ${doc.title}`}
            title="Ubah kategori"
          >
            <ArrowRightLeft size={15} aria-hidden="true" />
            <span>Kategori</span>
          </button>
          <button
            type="button"
            onClick={() => setLihatStatistik((value) => !value)}
            aria-expanded={lihatStatistik}
            className={s.statsButton}
            title="Lihat statistik unduhan"
          >
            <BarChart3 size={15} aria-hidden="true" />
            <span>Statistik</span>
          </button>
          <button
            type="button"
            onClick={hapus}
            disabled={deleteDoc.isPending}
            className={s.deleteButton}
            aria-label={`Hapus ${doc.title}`}
            title="Hapus laporan"
          >
            <Trash2 size={16} aria-hidden="true" />
          </button>
        </div>
      </div>

      {lihatStatistik && (
        <div className={s.statsPanel}>
          <div className={s.statsHeading}>
            <div>
              <span className={s.sectionEyebrow}>Aktivitas dokumen</span>
              <h5>Unduhan per bulan</h5>
            </div>
            <span className={s.statsTotal}>{JUMLAH.format(doc.downloadCount)} total unduhan</span>
          </div>

          {memuatStatistik && <p className={s.statsMessage} role="status">Memuat statistik...</p>}
          {statistikError && (
            <div className={s.statsMessage} role="alert">
              <span>Statistik belum dapat dimuat.</span>
              <button type="button" onClick={() => void ulangStatistik()} className={s.inlineAction}>
                Coba lagi
              </button>
            </div>
          )}
          {!memuatStatistik && !statistikError && statistik?.length === 0 && (
            <p className={s.statsMessage}>Belum ada unduhan yang tercatat per bulan.</p>
          )}
          {!memuatStatistik && !statistikError && statistik && statistik.length > 0 && (
            <div className={s.chart} role="img" aria-label={`Statistik unduhan ${doc.title}`}>
              {statistik.map((item) => (
                <div key={item.month} className={s.chartColumn}>
                  <span className={s.chartValue}>{JUMLAH.format(item.count)}</span>
                  <div className={s.chartTrack}>
                    <span
                      className={s.chartBar}
                      style={{ height: `${item.count === 0 ? 3 : Math.max((item.count / nilaiMaksimum) * 100, 8)}%` }}
                    />
                  </div>
                  <span className={s.chartLabel}>{item.month}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {dialogKategori && (
        <div className={s.modalBackdrop} onClick={() => setDialogKategori(false)}>
          <section
            className={s.categoryDialog}
            role="dialog"
            aria-modal="true"
            aria-labelledby={`change-category-${doc.id}`}
            onClick={(event) => event.stopPropagation()}
          >
            <header className={s.dialogHeader}>
              <div>
                <p className={s.sectionEyebrow}>Atur laporan</p>
                <h2 id={`change-category-${doc.id}`}>Ubah kategori</h2>
              </div>
              <button type="button" onClick={() => setDialogKategori(false)} className={s.closeButton} aria-label="Tutup dialog">
                <X size={18} aria-hidden="true" />
              </button>
            </header>
            <div className={s.dialogBody}>
              <p className={s.categoryDialogTitle}>{doc.title}</p>
              <label className={s.formField} htmlFor={`change-category-select-${doc.id}`}>
                <span className={s.dialogLabel}>Kategori laporan</span>
                <SelectControl
                  id={`change-category-select-${doc.id}`}
                  className={s.textInput}
                  value={categoryId}
                  onChange={(event) => setCategoryId(event.target.value)}
                >
                  {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
                </SelectControl>
              </label>
            </div>
            <footer className={s.dialogFooter}>
              <button type="button" onClick={() => setDialogKategori(false)} className={s.cancelButton}>Batal</button>
              <button
                type="button"
                onClick={() => void simpanKategori()}
                disabled={updateDoc.isPending || categoryId === doc.categoryId || categories.length === 0}
                className={s.publishButton}
              >
                {updateDoc.isPending ? "Menyimpan..." : "Simpan kategori"}
              </button>
            </footer>
          </section>
        </div>
      )}
    </li>
  );
}

function FormUnggah({ onTutup, categories }: { onTutup: () => void; categories: DocumentCategory[] }) {
  const createDoc = useCreateDocument();
  const fileInput = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [year, setYear] = useState(new Date().getFullYear());

  useEffect(() => {
    if (categories.length === 0) {
      setCategoryId("");
      return;
    }
    if (categories.some((category) => category.id === categoryId)) return;
    setCategoryId(
      (categories.find((category) => category.id === "20000000-0000-4000-8000-000000000001") ?? categories[0]).id,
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
      await createDoc.mutateAsync({ file, title, categoryId, year, status });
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
            <p className={s.sectionEyebrow}>Arsip perusahaan</p>
            <h2 id="upload-report-heading">Unggah laporan</h2>
          </div>
          <button type="button" onClick={onTutup} className={s.closeButton} aria-label="Tutup dialog">
            <X size={18} aria-hidden="true" />
          </button>
        </header>

        <div className={s.dialogBody}>
          <div className={s.uploadField}>
            <span className={s.dialogLabel}>Berkas PDF</span>
            <input
              ref={fileInput}
              type="file"
              accept="application/pdf,.pdf"
              onChange={(event) => pilihBerkas(event.target.files?.[0])}
              className={s.fileInput}
              aria-label="Pilih berkas PDF"
            />

            {file ? (
              <div className={s.selectedFile}>
                <span className={s.selectedFileIcon}><FileText size={18} aria-hidden="true" /></span>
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
                  aria-label="Hapus berkas yang dipilih"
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
                <span className={s.uploadZoneIcon}><Upload size={18} aria-hidden="true" /></span>
                <strong>Pilih berkas laporan</strong>
                <span>Format PDF · Maksimal 25 MB</span>
              </button>
            )}
          </div>

          <label className={s.formField} htmlFor="report-title">
            <span className={s.dialogLabel}>Judul laporan</span>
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
              <span className={s.dialogLabel}>Kategori</span>
              <SelectControl
                id="report-category"
                value={categoryId}
                onChange={(event) => setCategoryId(event.target.value)}
                className={s.textInput}
                disabled={categories.length === 0}
              >
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>{category.name}</option>
                ))}
              </SelectControl>
            </label>
            <label className={s.formField} htmlFor="report-year">
              <span className={s.dialogLabel}>Tahun laporan</span>
              <SelectControl
                id="report-year"
                value={year}
                onChange={(event) => setYear(Number(event.target.value))}
                className={s.textInput}
              >
                {tahunPilihan.map((value) => (
                  <option key={value} value={value}>{value}</option>
                ))}
              </SelectControl>
            </label>
          </div>
        </div>

        <footer className={s.dialogFooter}>
          <button type="button" onClick={onTutup} className={s.cancelButton}>
            Batal
          </button>
          <button
            type="button"
            onClick={() => void simpan("DRAFT")}
            disabled={createDoc.isPending || !file || !title.trim() || !categoryId}
            className={s.saveDraftButton}
          >
            Simpan draf
          </button>
          <button
            type="button"
            onClick={() => void simpan("PUBLISHED")}
            disabled={createDoc.isPending || !file || !title.trim() || !categoryId}
            className={s.publishButton}
          >
            {createDoc.isPending ? "Mengunggah..." : "Terbitkan"}
          </button>
        </footer>
      </section>
    </div>
  );
}
