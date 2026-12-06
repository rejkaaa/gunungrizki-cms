import { SelectControl } from "@/components/ui/SelectControl";
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  LoaderCircle,
  Plus,
  RotateCcw,
  Save,
  Send,
  Trash2,
} from "lucide-react";
import { RichTextEditor } from "@/components/editor/RichTextEditor";
import { FeaturedImagePicker } from "@/components/media/FeaturedImagePicker";
import {
  useProduct,
  useCreateProduct,
  useUpdateProduct,
} from "@/features/products/useProducts";
import {
  useProductCategories,
  type ProductCategorySpecialType,
} from "@/features/products/useProductCategories";
import type { Media } from "@/features/posts/usePosts";
import { getApiErrorMessage } from "@/lib/api";
import { toast } from "sonner";
import {
  useAutosave,
  ambilDraft,
  hapusDraft,
  useBeforeUnload,
  type DraftTersimpan,
} from "@/hooks/useAutosave";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import {
  extraDariProduk,
  extraKePayload,
  extraKosong,
  type ProductExtraForm,
} from "@/features/products/productExtra";
import { ProductCalculatorPanel, ProductSpecsPanel } from "./ProductExtraPanels";
import s from "./ProductFormPage.module.css";

function formatRupiah(nilai: string) {
  const angka = nilai.replace(/\D/g, "");
  return angka.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

type ProductFormDraft = {
  categoryId: string;
  name: string;
  slug: string;
  summary: string;
  content: string;
  status: "DRAFT" | "PUBLISHED";
  order: number;
  featuredImageId: string | null;
  featuredImage: Media | null;
  interestRate: string;
  interestNote: string;
  minimumAmount: string;
  adminFee: string;
  tenorMonthsMin: string;
  tenorMonthsMax: string;
  requirements: string[];
  benefits: string[];
  /** Spesifikasi bebas dan pengaturan kalkulator. Draf lama tidak memilikinya. */
  extra?: ProductExtraForm;
  /** Used to restore drafts saved before product categories became dynamic. */
  type?: ProductCategorySpecialType;
};

export function ProductFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = Boolean(id);
  const kunciDraft = id ?? "produk-baru";

  const {
    data: product,
    isLoading,
    isError,
    error,
    refetch,
  } = useProduct(id);
  const createProduct = useCreateProduct();
  const updateProduct = useUpdateProduct(id ?? "");
  const {
    data: categories,
    isLoading: categoriesLoading,
    isError: categoriesError,
  } = useProductCategories();

  const [categoryId, setCategoryId] = useState("");
  const categoryIdForForm = categoryId || (!isEdit ? categories?.[0]?.id ?? "" : "");
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [summary, setSummary] = useState("");
  const [content, setContent] = useState("");
  const [status, setStatus] = useState<"DRAFT" | "PUBLISHED">("DRAFT");
  const [order, setOrder] = useState(0);
  const [featuredImage, setFeaturedImage] = useState<Media | null>(null);
  const [interestRate, setInterestRate] = useState("");
  const [interestNote, setInterestNote] = useState("");
  const [minimumAmount, setMinimumAmount] = useState("");
  const [adminFee, setAdminFee] = useState("");
  const [tenorMonthsMin, setTenorMonthsMin] = useState("");
  const [tenorMonthsMax, setTenorMonthsMax] = useState("");
  const [requirements, setRequirements] = useState<string[]>([]);
  const [benefits, setBenefits] = useState<string[]>([]);
  const [extra, setExtra] = useState<ProductExtraForm>(extraKosong);
  const sudahDisimpan = useRef(false);
  const snapshotAwalForm = useRef<string | null>(null);
  const [adaPerubahan, setAdaPerubahan] = useState(false);
  const [formReady, setFormReady] = useState(!isEdit);
  const [tawaranDraft, setTawaranDraft] = useState<
    DraftTersimpan<ProductFormDraft> | null
  >(null);
  const confirm = useConfirm();

  useEffect(() => {
    snapshotAwalForm.current = null;
    sudahDisimpan.current = false;
    setAdaPerubahan(false);
    setFormReady(!isEdit);
  }, [id, isEdit]);

  useEffect(() => {
    if (!product) return;

    snapshotAwalForm.current = JSON.stringify({
      categoryId: product.categoryId,
      name: product.name,
      slug: product.slug,
      summary: product.summary ?? "",
      content: product.content,
      status: product.status,
      order: product.order,
      featuredImageId: product.featuredImage?.id ?? null,
      interestRate: product.interestRate ?? "",
      interestNote: product.interestNote ?? "",
      minimumAmount: product.minimumAmount ?? "",
      adminFee: product.adminFee ?? "",
      tenorMonthsMin: product.tenorMonthsMin?.toString() ?? "",
      tenorMonthsMax: product.tenorMonthsMax?.toString() ?? "",
      requirements: product.requirements?.map((item) => item.text) ?? [],
      benefits: product.benefits?.map((item) => item.text) ?? [],
      extra: extraDariProduk(product),
    });

    setCategoryId(product.categoryId);
    setName(product.name);
    setSlug(product.slug);
    setSummary(product.summary ?? "");
    setContent(product.content);
    setStatus(product.status);
    setOrder(product.order);
    setFeaturedImage(product.featuredImage);
    setInterestRate(product.interestRate ?? "");
    setInterestNote(product.interestNote ?? "");
    setMinimumAmount(product.minimumAmount ?? "");
    setAdminFee(product.adminFee ?? "");
    setTenorMonthsMin(product.tenorMonthsMin?.toString() ?? "");
    setTenorMonthsMax(product.tenorMonthsMax?.toString() ?? "");
    setRequirements(product.requirements?.map((item) => item.text) ?? []);
    setBenefits(product.benefits?.map((item) => item.text) ?? []);
    setExtra(extraDariProduk(product));
    setFormReady(true);
  }, [product]);

  const categoryType: ProductCategorySpecialType | null =
    categories?.find((category) => category.id === categoryIdForForm)?.specialType ?? null;

  async function save(status: "DRAFT" | "PUBLISHED") {
    if (!categoryIdForForm) {
      toast.error("Pilih kategori produk sebelum menyimpan.");
      return;
    }

    const payload = {
      categoryId: categoryIdForForm,
      name,
      content,
      summary: summary || undefined,
      slug: slug || undefined,
      status,
      order,
      featuredImageId: featuredImage?.id ?? null,
      interestRate: interestRate || null,
      interestNote: interestNote || null,
      minimumAmount: minimumAmount || null,
      adminFee: adminFee || null,
      tenorMonthsMin: tenorMonthsMin ? Number(tenorMonthsMin) : null,
      tenorMonthsMax: tenorMonthsMax ? Number(tenorMonthsMax) : null,
      requirements,
      benefits,
      ...extraKePayload(extra, categoryType),
    };

    try {
      if (isEdit) {
        await updateProduct.mutateAsync(payload);
      } else {
        await createProduct.mutateAsync(payload);
      }
      sudahDisimpan.current = true;
      hapusDraft(kunciDraft);
      setAdaPerubahan(false);
      toast.success(
        status === "PUBLISHED" ? "Produk diterbitkan" : "Draf tersimpan",
      );
      navigate("/produk");
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  }

  const isiForm = useMemo<ProductFormDraft>(
    () => ({
      categoryId: categoryIdForForm,
      name,
      slug,
      summary,
      content,
      status,
      order,
      featuredImageId: featuredImage?.id ?? null,
      featuredImage,
      interestRate,
      interestNote,
      minimumAmount,
      adminFee,
      tenorMonthsMin,
      tenorMonthsMax,
      requirements,
      benefits,
      extra,
    }),
    [
      categoryIdForForm,
      name,
      slug,
      summary,
      content,
      status,
      order,
      featuredImage,
      interestRate,
      interestNote,
      minimumAmount,
      adminFee,
      tenorMonthsMin,
      tenorMonthsMax,
      requirements,
      benefits,
      extra,
    ],
  );

  const { terakhirSimpan } = useAutosave(
    kunciDraft,
    isiForm,
    adaPerubahan && !sudahDisimpan.current,
  );
  useBeforeUnload(adaPerubahan);

  const snapshotForm = JSON.stringify({ ...isiForm, featuredImage: undefined });

  useEffect(() => {
    if (!formReady) return;
    if (snapshotAwalForm.current === null) {
      snapshotAwalForm.current = snapshotForm;
    }
    setAdaPerubahan(snapshotForm !== snapshotAwalForm.current);
  }, [formReady, snapshotForm]);

  // Periksa draf tersimpan saat form dibuka
  useEffect(() => {
    const draft = ambilDraft<ProductFormDraft>(kunciDraft);

    if (!draft) return;

    // Untuk mode edit, hanya tawarkan kalau draf lebih baru dari data server
    if (isEdit && product) {
      const waktuServer = new Date(product.updatedAt ?? 0).getTime();
      if (draft.waktu <= waktuServer) {
        hapusDraft(kunciDraft);
        return;
      }
    }

    setTawaranDraft(draft);
  }, [kunciDraft, isEdit, product]);

  function pulihkanDraft() {
    if (!tawaranDraft) return;

    const d = tawaranDraft.data;
    const legacyCategory = categories?.find((category) => category.specialType === d.type);
    setCategoryId(d.categoryId ?? legacyCategory?.id ?? categories?.[0]?.id ?? "");
    setName(d.name ?? "");
    setSlug(d.slug ?? "");
    setSummary(d.summary ?? "");
    setContent(d.content ?? "");
    setStatus(d.status ?? "DRAFT");
    setOrder(d.order ?? 0);
    setFeaturedImage(d.featuredImage ?? null);
    setInterestRate(d.interestRate ?? "");
    setInterestNote(d.interestNote ?? "");
    setMinimumAmount(d.minimumAmount ?? "");
    setAdminFee(d.adminFee ?? "");
    setTenorMonthsMin(d.tenorMonthsMin ?? "");
    setTenorMonthsMax(d.tenorMonthsMax ?? "");
    setRequirements(d.requirements ?? []);
    setBenefits(d.benefits ?? []);
    setExtra(d.extra ?? extraKosong());
    setTawaranDraft(null);
    toast.info("Draf dipulihkan");
  }

  async function kembali() {
    if (adaPerubahan) {
      const setuju = await confirm({
        judul: "Tinggalkan halaman ini?",
        pesan:
          "Perubahan yang belum disimpan akan tetap tersimpan sebagai draf otomatis.",
        teksSetuju: "Tinggalkan",
      });

      if (!setuju) return;
    }

    navigate("/produk");
  }

  const saving = createProduct.isPending || updateProduct.isPending;

  if (isEdit && isLoading) {
    return (
      <main className={s.page} data-ui="product-form">
        <div className={s.statePage} role="status" aria-live="polite">
          <LoaderCircle className={s.loadingIcon} size={20} aria-hidden="true" />
          <span>Memuat data produk...</span>
        </div>
      </main>
    );
  }

  if (isEdit && isError) {
    return (
      <main className={s.page} data-ui="product-form">
        <div className={s.statePage} role="alert">
          <h1>Produk belum dapat dimuat</h1>
          <p>{getApiErrorMessage(error)}</p>
          <div className={s.stateActions}>
            <button className={s.secondaryButton} type="button" onClick={kembali}>
              <ArrowLeft size={15} aria-hidden="true" />
              Kembali ke daftar
            </button>
            <button className={s.secondaryButton} type="button" onClick={() => void refetch()}>
              <RotateCcw size={15} aria-hidden="true" />
              Coba lagi
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className={s.page} data-ui="product-form">
      <header className={s.topbar}>
        <div className={s.topbarLead}>
          <button className={s.backButton} type="button" onClick={kembali} aria-label="Kembali ke daftar produk">
            <ArrowLeft size={16} aria-hidden="true" />
          </button>
          <div className={s.topbarCopy}>
            <span className={s.topbarEyebrow}>Produk</span>
            <span className={s.topbarName}>{name || (isEdit ? "Produk tanpa nama" : "Produk baru")}</span>
          </div>
          <span className={`${s.statusBadge} ${status === "PUBLISHED" ? s.statusPublished : s.statusDraft}`}>
            <span className={s.statusDot} aria-hidden="true" />
            {status === "PUBLISHED" ? "Terbit" : "Draf"}
          </span>
        </div>
        <div className={s.topbarActions}>
          <span className={s.autosaveState} role="status" aria-live="polite">
            <span className={`${s.savedDot} ${adaPerubahan && !terakhirSimpan ? s.pendingDot : ""}`} aria-hidden="true" />
            {terakhirSimpan
              ? `Tersimpan otomatis ${terakhirSimpan.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}`
              : adaPerubahan
                ? "Menunggu simpan otomatis"
                : "Semua perubahan tersimpan"}
          </span>
          <button
            type="button"
            onClick={() => save("DRAFT")}
            disabled={saving || !name.trim() || !categoryIdForForm}
            className={s.secondaryButton}
          >
            <Save size={15} aria-hidden="true" />
            Simpan draf
          </button>
          <button
            type="button"
            onClick={() => save("PUBLISHED")}
            disabled={saving || !name.trim() || !categoryIdForForm}
            className={s.publishButton}
          >
            {saving ? <LoaderCircle className={s.loadingIcon} size={15} aria-hidden="true" /> : <Send size={15} aria-hidden="true" />}
            {saving ? "Menyimpan..." : "Terbitkan"}
          </button>
        </div>
      </header>

      <div className={s.content}>
        <header className={s.pageIntro}>
          <div>
            <h1 className={s.title}>{isEdit ? "Ubah produk" : "Tambah produk"}</h1>
            <p className={s.subtitle}>
              {isEdit
                ? `Perbarui informasi${name ? ` untuk ${name}` : ""} yang tampil di website.`
                : "Lengkapi informasi produk sebelum menyimpannya atau menerbitkannya."}
            </p>
          </div>
          {!name.trim() && <p className={s.validationHint}>Isi nama produk untuk mengaktifkan aksi simpan.</p>}
        </header>

        <div className={s.layout}>
          <div className={s.mainColumn}>
            {tawaranDraft && (
              <section className={s.restoreNotice} aria-label="Draf tersedia">
                <div>
                  <h2>Ada perubahan tersimpan otomatis</h2>
                  <p>Pulihkan draf untuk melanjutkan perubahan terakhir.</p>
                </div>
                <div className={s.noticeActions}>
                  <button
                    type="button"
                    className={s.noticeTextButton}
                    onClick={() => {
                      hapusDraft(kunciDraft);
                      setTawaranDraft(null);
                    }}
                  >
                    Abaikan
                  </button>
                  <button
                    type="button"
                    className={s.noticeRestoreButton}
                    onClick={pulihkanDraft}
                    disabled={categoriesLoading || !categories?.length}
                  >
                    Pulihkan draf
                  </button>
                </div>
              </section>
            )}

            <section className={s.panel} aria-labelledby="product-basics-heading">
              <header className={s.panelHeader}>
                <div>
                  <h2 id="product-basics-heading" className={s.panelTitle}>Informasi dasar</h2>
                  <p className={s.panelDescription}>Nama dan ringkasan yang dikenali calon nasabah.</p>
                </div>
              </header>
              <div className={s.panelBody}>
                <Field id="product-name" label="Nama produk">
                  <input
                    id="product-name"
                    className={s.input}
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="Contoh: Tabungan Rizki Sejahtera"
                    autoComplete="off"
                  />
                </Field>

                <Field id="product-slug" label="Alamat halaman" hint="Bagian setelah /produk/ dapat disesuaikan.">
                  <div className={s.slugField}>
                    <span>/produk/</span>
                    <input
                      id="product-slug"
                      value={slug}
                      onChange={(event) => setSlug(event.target.value)}
                      placeholder="dibuat otomatis dari nama"
                      autoComplete="off"
                      spellCheck={false}
                    />
                  </div>
                </Field>

                <Field id="product-summary" label="Ringkasan" hint="Tampil pada daftar dan bagian ringkasan produk.">
                  <textarea
                    id="product-summary"
                    className={s.textarea}
                    value={summary}
                    onChange={(event) => setSummary(event.target.value)}
                    rows={3}
                    maxLength={300}
                    placeholder="Jelaskan manfaat utama produk dalam satu atau dua kalimat."
                    aria-describedby="summary-count"
                  />
                  <span id="summary-count" className={s.counter}>
                    {summary.length} / 300 karakter
                  </span>
                </Field>
              </div>
            </section>

            <section className={s.panel} aria-labelledby="product-data-heading">
              <header className={s.panelHeader}>
                <div>
                  <h2 id="product-data-heading" className={s.panelTitle}>Informasi produk</h2>
                  <p className={s.panelDescription}>
                    Data terstruktur ini digunakan pada tabel informasi dan perbandingan di website.
                  </p>
                </div>
              </header>
              <div className={s.panelBody}>
                <div className={s.fieldGrid}>
                  <Field id="interest-rate" label="Suku bunga (%)">
                    <input
                      id="interest-rate"
                      className={s.input}
                      value={interestRate}
                      onChange={(event) => setInterestRate(event.target.value.replace(/[^\d.]/g, ""))}
                      inputMode="decimal"
                      placeholder="4.25"
                    />
                  </Field>

                  <Field id="interest-note" label="Keterangan bunga">
                    <input
                      id="interest-note"
                      className={s.input}
                      value={interestNote}
                      onChange={(event) => setInterestNote(event.target.value)}
                      placeholder="Per tahun, dapat berubah sewaktu-waktu"
                    />
                  </Field>

                  <Field id="minimum-amount" label="Setoran minimum">
                    <div className={s.amountField}>
                      <span>Rp</span>
                      <input
                        id="minimum-amount"
                        value={formatRupiah(minimumAmount)}
                        onChange={(event) => setMinimumAmount(event.target.value.replace(/\D/g, ""))}
                        inputMode="numeric"
                        placeholder="0"
                      />
                    </div>
                  </Field>

                  <Field id="admin-fee" label="Biaya admin">
                    <div className={s.amountField}>
                      <span>Rp</span>
                      <input
                        id="admin-fee"
                        value={formatRupiah(adminFee)}
                        onChange={(event) => setAdminFee(event.target.value.replace(/\D/g, ""))}
                        inputMode="numeric"
                        placeholder="0"
                      />
                    </div>
                  </Field>

                  <Field id="tenor-min" label="Tenor minimum (bulan)">
                    <input
                      id="tenor-min"
                      className={s.input}
                      type="number"
                      min={0}
                      value={tenorMonthsMin}
                      onChange={(event) => setTenorMonthsMin(event.target.value)}
                      placeholder="—"
                    />
                  </Field>

                  <Field id="tenor-max" label="Tenor maksimum (bulan)">
                    <input
                      id="tenor-max"
                      className={s.input}
                      type="number"
                      min={0}
                      value={tenorMonthsMax}
                      onChange={(event) => setTenorMonthsMax(event.target.value)}
                      placeholder="—"
                    />
                  </Field>
                </div>

                <div className={s.listGrid}>
                  <DaftarTerurut label="Syarat" items={requirements} onChange={setRequirements} />
                  <DaftarTerurut label="Keunggulan" items={benefits} onChange={setBenefits} />
                </div>
              </div>
            </section>

            <ProductSpecsPanel
              specs={extra.specs}
              onChange={(specs) => setExtra((prev) => ({ ...prev, specs }))}
            />

            <ProductCalculatorPanel
              extra={extra}
              onChange={(bagian) => setExtra((prev) => ({ ...prev, ...bagian }))}
              categoryType={categoryType}
              interestRate={interestRate}
              minimumAmount={minimumAmount}
              tenorMonthsMin={tenorMonthsMin}
              tenorMonthsMax={tenorMonthsMax}
            />

            <section className={s.panel} aria-labelledby="product-description-heading">
              <header className={s.panelHeader}>
                <div>
                  <h2 id="product-description-heading" className={s.panelTitle}>Keterangan tambahan (opsional)</h2>
                  <p className={s.panelDescription}>
                    Penjelasan panjang yang tampil sebagai bagian &quot;Keterangan&quot; di halaman produk. Boleh dikosongkan.
                  </p>
                </div>
              </header>
              <div className={s.editorBody}>
                <RichTextEditor value={content} onChange={setContent} />
              </div>
            </section>
          </div>

          <aside className={s.sideColumn} aria-label="Pengaturan produk">
            <section className={s.panel} aria-labelledby="product-placement-heading">
              <header className={s.panelHeader}>
                <div>
                  <h2 id="product-placement-heading" className={s.panelTitle}>Penempatan</h2>
                  <p className={s.panelDescription}>Atur kategori dan posisi produk.</p>
                </div>
              </header>
              <div className={s.panelBody}>
                <Field id="product-category" label="Kategori produk">
                  <SelectControl
                    id="product-category"
                    className={s.select}
                    value={categoryIdForForm}
                    required
                    disabled={categoriesLoading || categoriesError || !categories?.length}
                    onChange={(event) => setCategoryId(event.target.value)}
                  >
                    {!categoryIdForForm && <option value="">Pilih kategori</option>}
                    {(categories ?? []).map((category) => (
                      <option key={category.id} value={category.id}>{category.name}</option>
                    ))}
                  </SelectControl>
                </Field>
                {categoriesLoading && <p className={s.panelDescription}>Memuat kategori produk...</p>}
                {categoriesError && (
                  <p className={s.panelDescription} role="alert">
                    Kategori tidak dapat dimuat. Muat ulang halaman atau coba lagi.
                  </p>
                )}
                {!categoriesLoading && !categoriesError && !categories?.length && (
                  <p className={s.panelDescription} role="status">
                    Buat kategori terlebih dahulu di tab Kategori pada daftar produk.
                  </p>
                )}
                <Field id="product-order" label="Urutan tampil" hint="Angka kecil tampil lebih dulu dalam kategori.">
                  <input
                    id="product-order"
                    className={s.input}
                    type="number"
                    min={0}
                    value={order}
                    onChange={(event) => setOrder(Number(event.target.value))}
                  />
                </Field>
              </div>
            </section>

            <section className={`${s.panel} ${s.imagePanel}`} aria-labelledby="product-image-heading">
              <header className={s.panelHeader}>
                <div>
                  <h2 id="product-image-heading" className={s.panelTitle}>Gambar utama</h2>
                  <p className={s.panelDescription}>Gambar ini mewakili produk di halaman publik.</p>
                </div>
              </header>
              <div className={s.imageBody}>
                <FeaturedImagePicker value={featuredImage} onChange={setFeaturedImage} />
              </div>
            </section>

          </aside>
        </div>
      </div>
    </main>
  );
}

function Field({
  label,
  id,
  hint,
  children,
}: {
  label: string;
  id: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={s.field}>
      <label className={s.fieldLabel} htmlFor={id}>
        {label}
      </label>
      {children}
      {hint && <small className={s.fieldHint}>{hint}</small>}
    </div>
  );
}

function DaftarTerurut({
  label,
  items,
  onChange,
}: {
  label: string;
  items: string[];
  onChange: (items: string[]) => void;
}) {
  function ubah(index: number, value: string) {
    onChange(items.map((item, i) => (i === index ? value : item)));
  }

  function geser(index: number, arah: -1 | 1) {
    const tujuan = index + arah;
    if (tujuan < 0 || tujuan >= items.length) return;

    const baru = [...items];
    [baru[index], baru[tujuan]] = [baru[tujuan], baru[index]];
    onChange(baru);
  }

  return (
    <section className={s.orderedList} aria-label={label}>
      <div className={s.listHeader}>
        <div>
          <h3 className={s.listTitle}>{label}</h3>
          <p className={s.listDescription}>Urutkan sesuai prioritas.</p>
        </div>
        <button
          type="button"
          onClick={() => onChange([...items, ""])}
          className={s.addButton}
        >
          <Plus size={15} aria-hidden="true" />
          Tambah
        </button>
      </div>

      <div className={s.listItems}>
        {items.length === 0 && (
          <p className={s.listEmpty}>Belum ada {label.toLowerCase()}.</p>
        )}

        {items.map((item, index) => (
          <div key={`${label}-${index}`} className={s.listRow}>
            <span className={s.listIndex}>{index + 1}</span>
            <input
              value={item}
              onChange={(e) => ubah(index, e.target.value)}
              placeholder={`${label} ${index + 1}`}
              aria-label={`${label} ${index + 1}`}
              className={s.listInput}
            />
            <button
              type="button"
              onClick={() => geser(index, -1)}
              disabled={index === 0}
              className={s.reorderButton}
              title="Naikkan urutan"
              aria-label={`Naikkan ${label.toLowerCase()} ${index + 1}`}
            >
              <ChevronUp size={16} />
            </button>
            <button
              type="button"
              onClick={() => geser(index, 1)}
              disabled={index === items.length - 1}
              className={s.reorderButton}
              title="Turunkan urutan"
              aria-label={`Turunkan ${label.toLowerCase()} ${index + 1}`}
            >
              <ChevronDown size={16} />
            </button>
            <button
              type="button"
              onClick={() => onChange(items.filter((_, i) => i !== index))}
              className={`${s.reorderButton} ${s.removeButton}`}
              title={`Hapus ${label.toLowerCase()}`}
              aria-label={`Hapus ${label.toLowerCase()} ${index + 1}`}
            >
              <Trash2 size={15} />
            </button>
          </div>
        ))}
      </div>
    </section>
  );
}
