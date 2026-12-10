import { SelectControl } from "@/components/ui/SelectControl";
import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { AlertCircle, ArrowLeft, RefreshCw, Settings2, X } from "lucide-react";
import { PageBuilder } from "@/components/pages/PageBuilder";
import {
  usePage,
  usePages,
  useCreatePage,
  useUpdatePage,
  type PagePayload,
  type HeaderMenuPosition,
} from "@/features/pages/usePages";
import type { Media } from "@/features/posts/usePosts";
import { FeaturedImagePicker } from "@/components/media/FeaturedImagePicker";
import { SeoChecker } from "@/components/seo/SeoChecker";
import { SeoPreview } from "@/components/seo/SeoPreview";
import { NoindexToggle } from "@/components/seo/NoindexToggle";
import { getApiErrorMessage } from "@/lib/api";
import { toast } from "sonner";
import styles from "./PageFormPage.module.css";
import {
  createEmptyPageLayout,
  hasRenderablePageContent,
  normalizePageLayout,
  toPersistedPageLayout,
  type PageLayoutEditorData,
} from "@/features/pages/page-layout";

const HEADER_POSITION_OPTIONS: { value: HeaderMenuPosition; label: string }[] = [
  { value: "BEFORE_PROFILE", label: "Before Profile" },
  { value: "AFTER_PROFILE", label: "After Profile" },
  { value: "AFTER_PRODUCTS", label: "After Products" },
  { value: "AFTER_ARTICLES", label: "After Articles" },
  { value: "AFTER_REPORTS", label: "After Reports" },
];

export function PageFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isEdit = Boolean(id);
  const {
    data: page,
    isLoading,
    isError: pageLoadError,
    error: pageError,
    refetch: retryPageLoad,
    isFetching: isRetryingPage,
  } = usePage(id);
  const { data: semuaHalaman } = usePages();
  const createPage = useCreatePage();
  const updatePage = useUpdatePage(id ?? "");
  const isMenuGroup = page?.isMenuGroup ?? searchParams.get("type") === "menu-group";

  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [content, setContent] = useState("");
  const [layoutData, setLayoutData] = useState<PageLayoutEditorData>(createEmptyPageLayout);
  const [builderEnabled, setBuilderEnabled] = useState(!isEdit);
  const [parentId, setParentId] = useState(searchParams.get("parentId") ?? "");
  const [headerPosition, setHeaderPosition] = useState<HeaderMenuPosition>("AFTER_PROFILE");
  const [metaTitle, setMetaTitle] = useState("");
  const [metaDescription, setMetaDescription] = useState("");
  const [featuredImage, setFeaturedImage] = useState<Media | null>(null);
  const [ogImage, setOgImage] = useState<Media | null>(null);
  const [noindex, setNoindex] = useState(false);
  const [pageSettingsOpen, setPageSettingsOpen] = useState(false);
  const initializedPageId = useRef<string | null>(null);

  useEffect(() => {
    if (!page || initializedPageId.current === page.id) return;
    initializedPageId.current = page.id;
    // The fetched page initializes the controlled edit form.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTitle(page.title);
    setSlug(page.slug ?? "");
    setContent(page.content);
    setLayoutData(normalizePageLayout(page.layoutData ?? createEmptyPageLayout()));
    setBuilderEnabled(Boolean(page.layoutData));
    setParentId(page.parentId ?? "");
    setHeaderPosition(page.headerPosition ?? "AFTER_PROFILE");
    setMetaTitle(page.metaTitle ?? "");
    setMetaDescription(page.metaDescription ?? "");
    setFeaturedImage(page.featuredImage);
    setOgImage(page.ogImage ?? null);
    setNoindex(page.noindex ?? false);
  }, [page]);

  useEffect(() => {
    if (!pageSettingsOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setPageSettingsOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [pageSettingsOpen]);

  const kandidatInduk = semuaHalaman?.filter((item) => item.id !== id) ?? [];
  const punyaAnak = Boolean(
    semuaHalaman?.find((item) => item.id === id)?.children?.length,
  );

  async function save(status: "DRAFT" | "PUBLISHED", stayInBuilder = false) {
    if (
      !isMenuGroup &&
      status === "PUBLISHED" &&
      builderEnabled &&
      !hasRenderablePageContent(layoutData)
    ) {
      toast.error("Tambahkan setidaknya satu blok yang siap ditampilkan sebelum menerbitkan.");
      return;
    }

    const payload: PagePayload = isMenuGroup
      ? {
          title,
          isMenuGroup: true,
          headerPosition,
          status,
        }
      : {
          title,
          content,
          ...(builderEnabled ? { layoutData: toPersistedPageLayout(layoutData) } : {}),
          slug: slug || undefined,
          status,
          parentId: parentId || null,
          featuredImageId: featuredImage?.id ?? null,
          metaTitle: metaTitle || undefined,
          metaDescription: metaDescription || undefined,
          ogImageId: ogImage?.id ?? null,
          noindex,
        };

    try {
      const savedPage = isEdit
        ? await updatePage.mutateAsync(payload)
        : await createPage.mutateAsync(payload);

      if (stayInBuilder) {
        toast.success(
          status === "PUBLISHED"
            ? "Perubahan pada halaman terbit tersimpan"
            : "Draf tersimpan",
        );
        if (!isEdit) navigate(`/halaman/${savedPage.id}`, { replace: true });
        return;
      }

      toast.success(status === "PUBLISHED" ? "Halaman diterbitkan" : "Draf tersimpan");
      navigate("/halaman");
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  }

  const saving = createPage.isPending || updatePage.isPending;

  if (isEdit && isLoading) {
    return (
      <div className="page-form-load-state" role="status" aria-live="polite">
        <div className="page-form-load-bar" />
        <div className="page-form-load-title" />
        <span>Loading page...</span>
      </div>
    );
  }

  if (isEdit && pageLoadError) {
    return (
      <section className="page-form-load-error" role="alert">
        <AlertCircle size={22} aria-hidden="true" />
        <div>
          <h1>Unable to load page</h1>
          <p>{getApiErrorMessage(pageError)}</p>
          <div className="page-form-load-error-actions">
            <button
              type="button"
              onClick={() => void retryPageLoad()}
              disabled={isRetryingPage}
              className="page-form-publish"
            >
              <RefreshCw size={15} className={isRetryingPage ? "is-spinning" : ""} aria-hidden="true" />
              Coba lagi
            </button>
            <button type="button" onClick={() => navigate("/halaman")} className="page-form-settings-button">
              Kembali ke halaman
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <div className={`page-form-editor min-h-dvh ${styles.formPage}`}>
      <header className="page-form-topbar">
        <div className="page-form-identity">
          <button
            type="button"
            onClick={() => navigate("/halaman")}
            aria-label="Back to pages"
            className="page-form-back-button"
          >
            <ArrowLeft size={17} />
          </button>
          <div className="page-form-title-fields">
            <label className="sr-only" htmlFor="page-title">
              {isMenuGroup ? "Menu group name" : "Page title"}
            </label>
            <input
              id="page-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder={isMenuGroup ? "Menu group name" : "Page title"}
              className="page-form-title-input"
            />
            {!isMenuGroup && (
              <>
                <label className="sr-only" htmlFor="page-slug">Page URL</label>
                <div className="page-form-slug-field">
                  <span>/</span>
                  <input
                    id="page-slug"
                    value={slug}
                    onChange={(event) => setSlug(event.target.value)}
                    placeholder="alamat-halaman"
                  />
                </div>
              </>
            )}
          </div>
          <span className={`page-form-status ${page?.status === "PUBLISHED" ? "is-published" : "is-draft"}`}>
            <i />
            {isEdit
              ? (page?.status === "PUBLISHED" ? "Published" : "Draft")
              : isMenuGroup ? "New menu group" : "New page"}
          </span>
        </div>
        <div className="page-form-actions">
          <button
            type="button"
            onClick={() => setPageSettingsOpen(true)}
            aria-haspopup="dialog"
            aria-expanded={pageSettingsOpen}
            className="page-form-settings-button"
          >
            <Settings2 size={16} />
            {isMenuGroup ? "Menu group settings" : "Page settings"}
          </button>
          <button
            type="button"
            onClick={() => save("DRAFT")}
            disabled={saving || !title.trim()}
            className="page-form-save-draft"
          >
            Save draft
          </button>
          <button
            type="button"
            onClick={() => save("PUBLISHED")}
            disabled={saving || !title.trim()}
            className="page-form-publish"
          >
            {saving ? "Saving..." : "Publish"}
          </button>
        </div>
      </header>

      <main className="page-form-editor-main">
        {isMenuGroup ? (
          <section className="page-form-legacy-state">
            <h1>Menu group without a public page</h1>
            <p>
              Setelah diterbitkan, nama grup tampil di header tanpa URL. Saat belum ada child yang
              terbit, nama tampil sebagai label saja; setelah ada child terbit, grup menjadi dropdown.
              Status grup mengatur navigasi, sedangkan status tiap halaman child mengatur akses URL.
            </p>
          </section>
        ) : builderEnabled ? (
          <>
            <PageBuilder
              value={layoutData}
              onChange={setLayoutData}
              onSave={() => void save(page?.status ?? "DRAFT", true)}
              isSaving={saving}
              canSave={Boolean(title.trim())}
            />
            {content.trim() && (
              <details className="page-form-legacy-content">
                <summary>Legacy content, kept for reference</summary>
                <div
                  className="prose-editor mt-4 max-h-72 overflow-auto bg-white p-4 text-sm"
                  dangerouslySetInnerHTML={{ __html: content }}
                />
              </details>
            )}
          </>
        ) : (
          <section className="page-form-legacy-state">
            <h1>This page still uses the legacy editor</h1>
            <p>
              Konten lama tetap dipakai di website sampai Anda mulai menyusun ulang di kanvas.
              Konten tersebut tidak akan dihapus dan tersedia sebagai referensi.
            </p>
            <div
              className="prose-editor page-form-legacy-preview"
              dangerouslySetInnerHTML={{ __html: content }}
            />
            <button
              type="button"
              onClick={() => {
                setLayoutData(createEmptyPageLayout());
                setBuilderEnabled(true);
              }}
              className="page-form-publish"
            >
              Start rebuilding
            </button>
          </section>
        )}
      </main>

      {pageSettingsOpen && (
        <div
          className="page-builder-dialog-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setPageSettingsOpen(false);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="page-settings-title"
            className="page-builder-dialog max-w-xl"
          >
            <header className="page-builder-dialog-header">
              <h2 id="page-settings-title">
                {isMenuGroup ? "Menu group settings" : "Page settings"}
              </h2>
              <button type="button" aria-label="Close" onClick={() => setPageSettingsOpen(false)}>
                <X size={18} />
              </button>
            </header>
            <div className="page-builder-settings-content page-form-metadata-fields">
              {isMenuGroup ? (
                <>
                  <label>
                    Header position
                    <SelectControl
                      value={headerPosition}
                      onChange={(event) => setHeaderPosition(event.target.value as HeaderMenuPosition)}
                    >
                      {HEADER_POSITION_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>{option.label}</option>
                      ))}
                    </SelectControl>
                  </label>
                  <p className="page-builder-settings-note">
                    Atur urutan grup dengan menyeretnya di daftar Halaman.
                  </p>
                </>
              ) : (
                <>
                  <label>
                    Parent page
                    {punyaAnak ? (
                      <small>Halaman ini memiliki sub-halaman, jadi harus tetap di tingkat atas.</small>
                    ) : (
                      <SelectControl value={parentId} onChange={(event) => setParentId(event.target.value)}>
                        <option value="">Top-level page</option>
                        {kandidatInduk.map((item) => (
                          <option key={item.id} value={item.id}>{item.title}</option>
                        ))}
                      </SelectControl>
                    )}
                    <small>Untuk mengubah urutan atau memindahkan sub-halaman, seret itemnya dari daftar Halaman.</small>
                  </label>
                  <label>
                    Google title ({metaTitle.length}/70)
                    <input
                      value={metaTitle}
                      onChange={(event) => setMetaTitle(event.target.value)}
                      maxLength={70}
                      placeholder={title || "Uses page title by default"}
                    />
                  </label>
                  <label>
                    Google description ({metaDescription.length}/160)
                    <textarea
                      value={metaDescription}
                      onChange={(event) => setMetaDescription(event.target.value)}
                      maxLength={160}
                      rows={4}
                    />
                  </label>
                  <SeoPreview
                    breadcrumb={`gunungrizki.co.id › ${slug || "alamat-halaman"}`}
                    title={metaTitle || title || "Judul halaman"}
                    description={metaDescription || "Tanpa deskripsi, Google memilih potongan teks halaman."}
                    image={ogImage ?? featuredImage}
                  />
                  <div>
                    <span style={{ display: "block", marginBottom: 6 }}>Gambar media sosial</span>
                    <FeaturedImagePicker value={ogImage} onChange={setOgImage} />
                    <small>Dipakai saat halaman dibagikan (WhatsApp, Facebook). Disarankan 1200×630 px.</small>
                  </div>
                  <NoindexToggle checked={noindex} onChange={setNoindex} />
                  <SeoChecker
                    title={title}
                    metaTitle={metaTitle}
                    metaDescription={metaDescription}
                    slug={slug}
                    featuredImage={featuredImage}
                    ogImage={ogImage}
                  />
                  {featuredImage && (
                    <p className="page-builder-settings-note">
                      Gambar utama lama tetap tersimpan. Halaman yang memakai kanvas mengambil gambar dari blok gambar.
                    </p>
                  )}
                </>
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
