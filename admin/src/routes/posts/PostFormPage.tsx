import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Check,
  Copy,
  ExternalLink,
  Eye,
  GripVertical,
  LoaderCircle,
  Save,
  Send,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { RichTextEditor } from "@/components/editor/RichTextEditor";
import { FeaturedImagePicker } from "@/components/media/FeaturedImagePicker";
import { FeaturedImageFocalPoint } from "@/components/media/FeaturedImageFocalPoint";
import { GalleryPicker } from "@/components/media/GalleryPicker";
import { RevisionPanel } from "@/components/revisions/RevisionPanel";
import { SeoChecker } from "@/components/seo/SeoChecker";
import { NoindexToggle } from "@/components/seo/NoindexToggle";
import { useCategories } from "@/features/categories/useCategories";
import {
  useCancelPostSchedule,
  useCreateWorkingDraft,
  usePost,
  usePublishPost,
  useSavePostDraft,
  useSchedulePost,
  type Media,
  type Post,
  type PostWorkingDraft,
  type WorkingDraftPayload,
} from "@/features/posts/usePosts";
import { getApiErrorMessage, api } from "@/lib/api";
import { useBeforeUnload } from "@/hooks/useAutosave";
import { slugify } from "@/lib/utils";
import { useQueryClient } from "@tanstack/react-query";
import s from "./PostFormPage.module.css";

function toWibInput(value?: string | null) {
  if (!value) return "";
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(value));
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((item) => item.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}T${part("hour")}:${part("minute")}`;
}

function fromWibInput(value: string) {
  return new Date(`${value}:00+07:00`).toISOString();
}

function formatWib(value?: string | null) {
  if (!value) return "";
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

function currentDraft(post: Post): PostWorkingDraft | Post {
  return post.workingDraft ?? post;
}

export function PostFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const postQuery = usePost(id);
  const createWorkingDraft = useCreateWorkingDraft();
  const saveDraft = useSavePostDraft(id ?? "");
  const publishPost = usePublishPost(id ?? "");
  const schedulePost = useSchedulePost(id ?? "");
  const cancelSchedule = useCancelPostSchedule(id ?? "");
  const { data: categories } = useCategories();

  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);
  const [excerpt, setExcerpt] = useState("");
  const [content, setContent] = useState("");
  const [categoryIds, setCategoryIds] = useState<string[]>([]);
  const [featuredImage, setFeaturedImage] = useState<Media | null>(null);
  const [featuredImageFocalX, setFeaturedImageFocalX] = useState(50);
  const [featuredImageFocalY, setFeaturedImageFocalY] = useState(50);
  const [ogImage, setOgImage] = useState<Media | null>(null);
  const [noindex, setNoindex] = useState(false);
  const [gallery, setGallery] = useState<Media[]>([]);
  const [metaTitle, setMetaTitle] = useState("");
  const [metaDescription, setMetaDescription] = useState("");
  const [scheduleInput, setScheduleInput] = useState("");
  const [initialized, setInitialized] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const [saveError, setSaveError] = useState("");
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewVersion, setPreviewVersion] = useState(0);
  const [showLivePreview, setShowLivePreview] = useState(false);
  const [isPreparingPreview, setIsPreparingPreview] = useState(false);
  const [previewError, setPreviewError] = useState("");
  const [splitPercent, setSplitPercent] = useState(58);
  const [isStackedPreview, setIsStackedPreview] = useState(false);
  const createStarted = useRef(false);
  const loadedId = useRef<string | null>(null);
  const latestPayload = useRef<WorkingDraftPayload | null>(null);
  const savedSchedule = useRef("");
  const saveQueue = useRef<Promise<unknown>>(Promise.resolve());
  const splitPaneRef = useRef<HTMLElement | null>(null);
  const topbarRef = useRef<HTMLElement | null>(null);
  const dividerPointerId = useRef<number | null>(null);
  const splitPercentRef = useRef(58);

  useLayoutEffect(() => {
    const topbar = topbarRef.current;
    const page = topbar?.closest<HTMLElement>('[data-ui="article-editor"]');
    if (!topbar || !page) return;

    const measureTopbar = () => {
      page.style.setProperty(
        "--article-topbar-height",
        `${topbar.getBoundingClientRect().height}px`,
      );
    };

    measureTopbar();
    const observer = new ResizeObserver(measureTopbar);
    observer.observe(topbar);

    return () => {
      observer.disconnect();
      page.style.removeProperty("--article-topbar-height");
    };
  }, []);

  const queueSave = useCallback(
    (snapshot: WorkingDraftPayload) => {
      const request = saveQueue.current.then(async () => {
        const updated = await saveDraft.mutateAsync(snapshot);
        setPreviewVersion((version) => version + 1);
        return updated;
      });
      saveQueue.current = request.then(
        () => undefined,
        () => undefined,
      );
      return request;
    },
    [saveDraft.mutateAsync],
  );

  const payload: WorkingDraftPayload = {
    title,
    slug,
    excerpt: excerpt || null,
    content,
    metaTitle: metaTitle || null,
    metaDescription: metaDescription || null,
    categoryIds,
    featuredImageId: featuredImage?.id ?? null,
    featuredImageFocalX,
    featuredImageFocalY,
    ogImageId: ogImage?.id ?? null,
    noindex,
    galleryIds: gallery.map((media) => media.id),
  };
  latestPayload.current = payload;

  useBeforeUnload(dirty || scheduleInput !== savedSchedule.current);

  useEffect(() => {
    const query = window.matchMedia("(max-width: 860px)");
    const updateOrientation = () => setIsStackedPreview(query.matches);
    updateOrientation();
    query.addEventListener("change", updateOrientation);
    return () => query.removeEventListener("change", updateOrientation);
  }, []);

  useEffect(() => {
    if (!showLivePreview) return;
    const previousOverflow = document.body.style.overflow;
    const sidebar = document.querySelector<HTMLElement>(
      '[data-ui="admin-sidebar"]',
    );
    const previousInert = sidebar?.inert ?? false;
    const previousAriaHidden = sidebar?.getAttribute("aria-hidden");
    document.body.style.overflow = "hidden";
    if (sidebar) {
      sidebar.inert = true;
      sidebar.setAttribute("aria-hidden", "true");
    }
    return () => {
      document.body.style.overflow = previousOverflow;
      if (sidebar) {
        sidebar.inert = previousInert;
        if (previousAriaHidden === null) sidebar.removeAttribute("aria-hidden");
        else sidebar.setAttribute("aria-hidden", previousAriaHidden);
      }
    };
  }, [showLivePreview]);

  function updateSplitPercent(value: number, updateState = true) {
    const next = Math.min(72, Math.max(28, value));
    splitPercentRef.current = next;
    splitPaneRef.current?.style.setProperty("--editor-share", `${next}%`);
    if (updateState) setSplitPercent(next);
  }

  function startDividerDrag(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return;
    event.preventDefault();
    dividerPointerId.current = event.pointerId;
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function moveDivider(event: ReactPointerEvent<HTMLDivElement>) {
    if (dividerPointerId.current !== event.pointerId || !splitPaneRef.current)
      return;
    const bounds = splitPaneRef.current.getBoundingClientRect();
    const stacked = window.matchMedia("(max-width: 860px)").matches;
    const axisSize = stacked ? bounds.height : bounds.width;
    const pointerOffset = stacked
      ? event.clientY - bounds.top
      : event.clientX - bounds.left;
    updateSplitPercent(
      ((pointerOffset - 7) / Math.max(1, axisSize - 14)) * 100,
      false,
    );
  }

  function endDividerDrag(event: ReactPointerEvent<HTMLDivElement>) {
    if (dividerPointerId.current !== event.pointerId) return;
    dividerPointerId.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    setSplitPercent(splitPercentRef.current);
  }

  function nudgeDivider(event: ReactKeyboardEvent<HTMLDivElement>) {
    const amount = event.shiftKey ? 5 : 2;
    let next: number | null = null;
    if (isStackedPreview && event.key === "ArrowDown")
      next = splitPercentRef.current + amount;
    if (isStackedPreview && event.key === "ArrowUp")
      next = splitPercentRef.current - amount;
    if (!isStackedPreview && event.key === "ArrowRight")
      next = splitPercentRef.current + amount;
    if (!isStackedPreview && event.key === "ArrowLeft")
      next = splitPercentRef.current - amount;
    if (event.key === "Home") next = 28;
    if (event.key === "End") next = 72;
    if (next === null) return;
    event.preventDefault();
    updateSplitPercent(next);
  }

  useEffect(() => {
    if (id) return;
    if (createStarted.current) return;
    createStarted.current = true;
    createWorkingDraft
      .mutateAsync()
      .then((post) => navigate(`/artikel/${post.id}`, { replace: true }))
      .catch((error) => toast.error(getApiErrorMessage(error)));
  }, [id, createWorkingDraft.mutateAsync, navigate]);

  useEffect(() => {
    const post = postQuery.data;
    if (!id || !post || loadedId.current === id) return;
    const source = currentDraft(post);
    setTitle(source.title ?? "");
    setSlug(source.slug ?? "");
    const isFreshDraft =
      post.status === "DRAFT" &&
      !post.workingDraft?.title &&
      post.title === "Artikel baru";
    setSlugManuallyEdited(!isFreshDraft);
    setExcerpt(source.excerpt ?? "");
    setContent(source.content ?? "");
    setMetaTitle(source.metaTitle ?? "");
    setMetaDescription(source.metaDescription ?? "");
    setCategoryIds(
      source.categories?.map((category) => category.id) ??
        ("categoryId" in source && source.categoryId
          ? [source.categoryId]
          : []),
    );
    setFeaturedImage(source.featuredImage ?? null);
    setFeaturedImageFocalX(source.featuredImageFocalX ?? 50);
    setFeaturedImageFocalY(source.featuredImageFocalY ?? 50);
    setOgImage(source.ogImage ?? null);
    setNoindex(source.noindex ?? false);
    setGallery(source.gallery?.map((item) => item.media) ?? []);
    const scheduleValue = toWibInput(post.workingDraft?.scheduledAt);
    setScheduleInput(scheduleValue);
    savedSchedule.current = scheduleValue;
    setLastSaved(
      post.workingDraft?.updatedAt
        ? new Date(post.workingDraft.updatedAt)
        : null,
    );
    setDirty(false);
    setSaveError("");
    loadedId.current = id;
    setInitialized(true);
  }, [id, postQuery.data]);

  useEffect(() => {
    if (!id || !initialized || !dirty || !latestPayload.current) return;
    const snapshot = {
      ...latestPayload.current,
      galleryIds: [...latestPayload.current.galleryIds],
    };
    const timer = window.setTimeout(async () => {
      try {
        await queueSave(snapshot);
        setLastSaved(new Date());
        setSaveError("");
        if (JSON.stringify(latestPayload.current) === JSON.stringify(snapshot))
          setDirty(false);
      } catch (error) {
        setSaveError(getApiErrorMessage(error));
      }
    }, 900);
    return () => window.clearTimeout(timer);
  }, [
    id,
    initialized,
    dirty,
    title,
    slug,
    excerpt,
    content,
    categoryIds,
    featuredImage,
    ogImage,
    noindex,
    gallery,
    metaTitle,
    metaDescription,
    queueSave,
  ]);

  const markDirty = useCallback(() => setDirty(true), []);

  async function saveNow() {
    if (!id || !latestPayload.current)
      throw new Error("Draf belum siap disimpan.");
    const snapshot = {
      ...latestPayload.current,
      galleryIds: [...latestPayload.current.galleryIds],
    };
    const updated = await queueSave(snapshot);
    setLastSaved(new Date());
    setSaveError("");
    if (JSON.stringify(latestPayload.current) === JSON.stringify(snapshot))
      setDirty(false);
    return updated;
  }

  async function saveAsDraft() {
    try {
      await saveNow();
      toast.success("Draf tersimpan");
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  }

  async function publish() {
    if (title.trim().length < 5 || content.trim().length < 10) {
      toast.error("Lengkapi judul dan isi artikel sebelum menerbitkan.");
      return;
    }
    try {
      await saveNow();
      await publishPost.mutateAsync();
      toast.success("Artikel diterbitkan");
      navigate("/artikel");
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  }

  async function schedule() {
    if (!scheduleInput) {
      toast.error("Pilih tanggal dan jam terbit.");
      return;
    }
    try {
      await saveNow();
      const iso = fromWibInput(scheduleInput);
      await schedulePost.mutateAsync(iso);
      savedSchedule.current = scheduleInput;
      toast.success(`Terbit dijadwalkan ${formatWib(iso)} WIB`);
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  }

  async function cancelScheduled() {
    try {
      await cancelSchedule.mutateAsync();
      setScheduleInput("");
      savedSchedule.current = "";
      toast.success("Jadwal terbit dibatalkan; draf tetap tersimpan");
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  }

  async function ensurePreviewUrl() {
    if (!id) return;
    if (previewUrl) return previewUrl;
    const siteUrl = import.meta.env.VITE_SITE_URL?.replace(/\/+$/, "");
    if (!siteUrl) throw new Error("Alamat website publik belum diatur.");
    const result = await api.post(`/posts/${id}/preview-token`);
    const url = `${siteUrl}/pratinjau/${result.data.previewToken}`;
    setPreviewUrl(url);
    return url;
  }

  async function openLivePreview() {
    if (!id) return;
    setShowLivePreview(true);
    setIsPreparingPreview(true);
    setPreviewError("");
    try {
      await saveNow();
      await ensurePreviewUrl();
    } catch (error) {
      const message = getApiErrorMessage(error);
      setPreviewError(message);
      toast.error(`Pratinjau gagal disiapkan: ${message}`);
    } finally {
      setIsPreparingPreview(false);
    }
  }

  async function copyPreviewLink() {
    if (!id) return;
    try {
      await saveNow();
      const url = await ensurePreviewUrl();
      if (!url) throw new Error("Tautan pratinjau belum tersedia.");
      await navigator.clipboard.writeText(url);
      toast.success("Tautan pratinjau draf disalin");
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  }

  function restoreDraft(restored?: Post) {
    if (!restored?.workingDraft) {
      void queryClient.invalidateQueries({ queryKey: ["posts", id] });
      return;
    }
    const draft = restored.workingDraft;
    setTitle(draft.title);
    setSlug(draft.slug);
    setExcerpt(draft.excerpt ?? "");
    setContent(draft.content);
    setMetaTitle(draft.metaTitle ?? "");
    setMetaDescription(draft.metaDescription ?? "");
    setCategoryIds(
      draft.categories?.map((category) => category.id) ??
        (draft.categoryId ? [draft.categoryId] : []),
    );
    setFeaturedImage(draft.featuredImage);
    setFeaturedImageFocalX(draft.featuredImageFocalX ?? 50);
    setFeaturedImageFocalY(draft.featuredImageFocalY ?? 50);
    setOgImage(draft.ogImage);
    setNoindex(draft.noindex ?? false);
    setGallery(draft.gallery.map((item) => item.media));
    setDirty(false);
    setLastSaved(new Date(draft.updatedAt));
    queryClient.setQueryData(["posts", id], restored);
  }

  const post = postQuery.data;
  const isPublished = post?.status === "PUBLISHED";
  const isScheduled = Boolean(post?.workingDraft?.scheduledAt);
  const busy =
    saveDraft.isPending ||
    publishPost.isPending ||
    schedulePost.isPending ||
    cancelSchedule.isPending;
  const ready = Boolean(id && initialized && post);

  if (id && postQuery.isError) {
    return (
      <div className={s.content}>
        <div className={s.error}>{getApiErrorMessage(postQuery.error)}</div>
      </div>
    );
  }
  if (!id) {
    return (
      <div className={s.loading}>
        {createWorkingDraft.isError ? (
          getApiErrorMessage(createWorkingDraft.error)
        ) : (
          <>
            <LoaderCircle size={17} className="animate-spin" /> Menyiapkan
            editor artikel…
          </>
        )}
      </div>
    );
  }
  if (postQuery.isLoading || !initialized) {
    return (
      <div className={s.loading}>
        <LoaderCircle size={17} className="animate-spin" /> Menyiapkan editor
        artikel…
      </div>
    );
  }

  return (
    <div
      className={`${s.page}${showLivePreview ? ` ${s.livePreviewPage}` : ""}`}
      data-ui="article-editor"
    >
      <header ref={topbarRef} className={s.topbar}>
        <div className={s.identity}>
          <Link className={s.back} to="/artikel" aria-label="Back to articles">
            <ArrowLeft size={16} />
          </Link>
          <div className={s.crumbs}>
            <span>Articles</span>
            <span aria-hidden="true">/</span>
            <span className={s.crumbCurrent}>
              {title.trim() || "New article"}
            </span>
          </div>
          <span className={s.saveState} role="status">
            <span
              className={
                dirty || saveDraft.isPending ? s.savingDot : s.savedDot
              }
            />
            {saveError
              ? "Unsaved"
              : dirty || saveDraft.isPending
                ? "Saving…"
                : lastSaved
                  ? `Saved ${lastSaved.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}`
                  : "Working draft"}
          </span>
        </div>
        <div className={s.actions}>
          {id && (
            <button
              type="button"
              className={s.button}
              onClick={() =>
                showLivePreview
                  ? setShowLivePreview(false)
                  : void openLivePreview()
              }
              disabled={isPreparingPreview}
              aria-pressed={showLivePreview}
            >
              {isPreparingPreview ? (
                <LoaderCircle size={14} className="animate-spin" />
              ) : showLivePreview ? (
                <X size={14} />
              ) : (
                <Eye size={14} />
              )}
              {showLivePreview ? "Close preview" : "Preview"}
            </button>
          )}
          <button
            type="button"
            className={s.button}
            onClick={saveAsDraft}
            disabled={!ready || busy}
          >
            <Save size={14} /> Save draft
          </button>
          <button
            type="button"
            className={s.publish}
            onClick={publish}
            disabled={!ready || busy}
          >
            <Send size={14} /> Publish
          </button>
        </div>
      </header>

      <main
        ref={splitPaneRef}
        className={`${s.content}${showLivePreview ? ` ${s.livePreviewContent}` : ""}`}
        style={
          showLivePreview
            ? ({ "--editor-share": `${splitPercent}%` } as CSSProperties)
            : undefined
        }
      >
        <div
          id={showLivePreview ? "live-editor-pane" : undefined}
          className={showLivePreview ? s.liveEditorPane : undefined}
        >
          <div className={showLivePreview ? s.liveEditorInner : undefined}>
            <div className={s.intro}>
              <h1 className={s.heading}>
                {isPublished ? "Edit article" : "New article"}
              </h1>
              <p className={s.summary}>
                {isPublished
                  ? "Perubahan tersimpan sebagai draf kerja. Versi terbit tetap tayang sampai kamu menerbitkan perubahan ini."
                  : "Artikel disimpan otomatis sebagai draf kerja dan dapat dilanjutkan editor lain."}
              </p>
            </div>

            {saveError && (
              <p className={s.error} role="alert">
                Draf belum tersimpan: {saveError}
              </p>
            )}

            <div className={s.grid}>
              <div className={s.mainColumn}>
                <section
                  className={`${s.surface} ${s.writing}`}
                  aria-label="Content"
                >
                  <input
                    className={s.titleInput}
                    value={title}
                    onChange={(event) => {
                      const value = event.target.value;
                      setTitle(value);
                      if (!slugManuallyEdited) setSlug(slugify(value));
                      markDirty();
                    }}
                    placeholder="Title"
                    aria-label="Title"
                  />
                  <div className={s.slugLine}>
                    <span className={s.slugPrefix}>
                      {import.meta.env.VITE_SITE_URL?.replace(
                        /^https?:\/\//,
                        "",
                      ) || "gunungrizki.co.id"}
                      /artikel/
                    </span>
                    <input
                      className={s.slugInput}
                      value={slug}
                      onChange={(event) => {
                        setSlugManuallyEdited(true);
                        setSlug(event.target.value);
                        markDirty();
                      }}
                      aria-label="Slug"
                    />
                  </div>

                  <div className={`${s.field} ${s.summaryField}`}>
                    <label className={s.label} htmlFor="post-excerpt">
                      Excerpt
                    </label>
                    <textarea
                      id="post-excerpt"
                      className={s.textarea}
                      value={excerpt}
                      onChange={(event) => {
                        setExcerpt(event.target.value);
                        markDirty();
                      }}
                      rows={3}
                      maxLength={300}
                      placeholder="Ringkasan singkat untuk daftar dan pratinjau artikel."
                    />
                    <span className={s.counter}>
                      {excerpt.length}/300 karakter
                    </span>
                  </div>

                  <div className={s.bodyLabel}>
                    <label className={s.label}>Content</label>
                    <span className={s.helper}>
                      Perubahan otomatis tersimpan di draf kerja
                    </span>
                  </div>
                  <div className={s.editorFrame}>
                    <RichTextEditor
                      value={content}
                      onChange={(value) => {
                        setContent(value);
                        markDirty();
                      }}
                      enableImageAlignment
                    />
                  </div>
                </section>

                <section className={s.surface}>
                  <header className={s.panelHeader}>
                    <h2 className={s.panelTitle}>SEO</h2>
                  </header>
                  <div className={s.panelBody}>
                    <p className={s.helper}>
                      Kosongkan agar metadata mengikuti judul dan ringkasan
                      artikel.
                    </p>
                    <label className={s.field}>
                      <span className={s.label}>Meta title</span>
                      <input
                        className={s.input}
                        value={metaTitle}
                        maxLength={60}
                        onChange={(event) => {
                          setMetaTitle(event.target.value);
                          markDirty();
                        }}
                      />
                      <span
                        className={`${s.counter} ${metaTitle.length > 60 ? s.counterError : metaTitle.length > 55 ? s.counterWarning : ""}`}
                      >
                        {metaTitle.length}/60 karakter
                      </span>
                    </label>
                    <label className={s.field}>
                      <span className={s.label}>Meta description</span>
                      <textarea
                        className={s.textarea}
                        rows={3}
                        value={metaDescription}
                        maxLength={160}
                        onChange={(event) => {
                          setMetaDescription(event.target.value);
                          markDirty();
                        }}
                      />
                      <span
                        className={`${s.counter} ${metaDescription.length > 160 ? s.counterError : metaDescription.length > 145 ? s.counterWarning : ""}`}
                      >
                        {metaDescription.length}/160 karakter
                      </span>
                    </label>
                    <div className={s.seoPreview}>
                      <span className={s.seoUrl}>
                        gunungrizki.co.id › artikel › {slug || "slug-artikel"}
                      </span>
                      <span className={s.seoTitle}>
                        {metaTitle || title || "Article title"}
                      </span>
                      <span className={s.seoDescription}>
                        {metaDescription ||
                          excerpt ||
                          "Ringkasan artikel akan tampil di sini."}
                      </span>
                    </div>
                    <NoindexToggle
                      checked={noindex}
                      onChange={(value) => {
                        setNoindex(value);
                        markDirty();
                      }}
                    />
                    <SeoChecker
                      title={title}
                      metaTitle={metaTitle}
                      metaDescription={metaDescription}
                      excerpt={excerpt}
                      contentHtml={content}
                      slug={slug}
                      featuredImage={featuredImage}
                      ogImage={ogImage}
                    />
                  </div>
                </section>

                {id && (
                  <section className={s.surface}>
                    <header className={s.panelHeader}>
                      <h2 className={s.panelTitle}>Revisions</h2>
                    </header>
                    <div className={s.panelBody}>
                      <RevisionPanel
                        postId={id}
                        isiSekarang={content}
                        onRestored={restoreDraft}
                      />
                    </div>
                  </section>
                )}
              </div>

              <aside className={s.sideColumn}>
                <div
                  className={s.sideColumnScroll}
                  role="region"
                  aria-label="Article settings"
                  tabIndex={0}
                >
                <section className={`${s.panel} ${s.publicationPanel}`}>
                  <header className={s.panelHeader}>
                    <h2 className={s.panelTitle}>Publishing</h2>
                  </header>
                  <div className={s.panelBody}>
                    <p className={s.publishedState}>
                      <span
                        className={`${s.stateMark} ${!isPublished ? s.stateMarkDraft : ""}`}
                      />
                      {isPublished
                        ? "Published version is live"
                        : "Draft not published"}
                    </p>
                    <p className={s.publicationCopy}>
                      {isPublished
                        ? "Perubahan di editor tidak mengubah artikel publik sebelum diterbitkan."
                        : "Artikel ini hanya tersimpan di CMS sampai diterbitkan."}
                    </p>
                    {post?.workingDraft?.updatedBy && (
                      <p className={s.lastEditor}>
                        Terakhir diubah oleh{" "}
                        <strong>{post.workingDraft.updatedBy.name}</strong>
                      </p>
                    )}

                    <label className={s.scheduleLabel} htmlFor="post-schedule">
                      Schedule publication
                    </label>
                    <input
                      id="post-schedule"
                      className={s.input}
                      type="datetime-local"
                      value={scheduleInput}
                      onChange={(event) => setScheduleInput(event.target.value)}
                    />
                    <span className={s.zone}>
                      Waktu mengikuti Asia/Jakarta (WIB).
                    </span>
                    <button
                      type="button"
                      className={s.button}
                      onClick={schedule}
                      disabled={!ready || busy || !scheduleInput}
                    >
                      {schedulePost.isPending ? (
                        <LoaderCircle size={14} className="animate-spin" />
                      ) : (
                        <Check size={14} />
                      )}
                      Schedule
                    </button>
                    {isScheduled && (
                      <div className={s.notice}>
                        {isPublished
                          ? "Versi terbit tetap tayang. Perubahan baru diterapkan"
                          : "Artikel akan terbit"}{" "}
                        pada {formatWib(post?.workingDraft?.scheduledAt)} WIB.
                        <button
                          type="button"
                          className={`${s.button} ${s.outlineDanger}`}
                          onClick={cancelScheduled}
                          disabled={busy}
                        >
                          <X size={13} /> Cancel schedule
                        </button>
                      </div>
                    )}
                    <button
                      type="button"
                      className={s.button}
                      onClick={saveAsDraft}
                      disabled={!ready || busy}
                    >
                      <Save size={14} /> Save changes
                    </button>
                  </div>
                </section>

                <section className={s.panel}>
                  <header className={s.panelHeader}>
                    <h2 className={s.panelTitle}>Featured image</h2>
                  </header>
                  <div className={s.panelBody}>
                    <p className={s.helper}>
                      Pilih gambar dari pustaka aset bersama atau unggah yang
                      baru.
                    </p>
                    <FeaturedImagePicker
                      value={featuredImage}
                      onChange={(value) => {
                        if (value?.id !== featuredImage?.id) {
                          setFeaturedImageFocalX(50);
                          setFeaturedImageFocalY(50);
                        }
                        setFeaturedImage(value);
                        markDirty();
                      }}
                    />
                    {featuredImage && (
                      <FeaturedImageFocalPoint
                        media={featuredImage}
                        focalX={featuredImageFocalX}
                        focalY={featuredImageFocalY}
                        onChange={(x, y) => {
                          setFeaturedImageFocalX(x);
                          setFeaturedImageFocalY(y);
                          markDirty();
                        }}
                      />
                    )}
                    <Link
                      className={s.helper}
                      to="/media"
                      target="_blank"
                      rel="noreferrer"
                    >
                      Manage metadata in the asset library
                    </Link>
                  </div>
                </section>

                <section className={s.panel}>
                  <header className={s.panelHeader}>
                    <h2 className={s.panelTitle}>Gallery</h2>
                  </header>
                  <div className={s.panelBody}>
                    <GalleryPicker
                      value={gallery}
                      onChange={(value) => {
                        setGallery(value);
                        markDirty();
                      }}
                    />
                  </div>
                </section>

                <section className={s.panel}>
                  <header className={s.panelHeader}>
                    <h2 className={s.panelTitle}>Categories</h2>
                  </header>
                  <div className={s.panelBody}>
                    <fieldset className={s.categoryList}>
                      <legend className={s.label}>
                        Select one or more categories
                      </legend>
                      {categories?.map((category) => (
                        <label className={s.categoryChoice} key={category.id}>
                          <input
                            type="checkbox"
                            checked={categoryIds.includes(category.id)}
                            onChange={(event) => {
                              setCategoryIds((current) =>
                                event.target.checked
                                  ? [...new Set([...current, category.id])]
                                  : current.filter((id) => id !== category.id),
                              );
                              markDirty();
                            }}
                          />
                          <span>{category.name}</span>
                        </label>
                      ))}
                      {categories?.length === 0 && (
                        <p className={s.helper}>
                          Artikel belum memiliki kategori.
                        </p>
                      )}
                    </fieldset>
                    <p className={s.helper}>
                      {categoryIds.length
                        ? `${categoryIds.length} kategori dipilih.`
                        : "Artikel dapat diterbitkan tanpa kategori."}
                    </p>
                    {categories?.length === 0 && (
                      <Link className={s.helper} to="/kategori">
                        Add category
                      </Link>
                    )}
                  </div>
                </section>

                <section className={s.panel}>
                  <header className={s.panelHeader}>
                    <h2 className={s.panelTitle}>Social sharing image</h2>
                  </header>
                  <div className={s.panelBody}>
                    <p className={s.helper}>
                      Dipakai sebagai gambar Open Graph saat artikel dibagikan.
                    </p>
                    <FeaturedImagePicker
                      value={ogImage}
                      onChange={(value) => {
                        setOgImage(value);
                        markDirty();
                      }}
                    />
                  </div>
                </section>
                </div>
              </aside>
            </div>
          </div>
        </div>
        {showLivePreview && (
          <div
            className={s.previewDivider}
            role="separator"
            aria-label="Resize editor and preview panes"
            aria-controls="live-editor-pane live-preview-pane"
            aria-orientation={isStackedPreview ? "horizontal" : "vertical"}
            aria-valuemin={28}
            aria-valuemax={72}
            aria-valuenow={Math.round(splitPercent)}
            aria-valuetext={`Editor ${Math.round(splitPercent)}%, preview ${Math.round(100 - splitPercent)}%`}
            tabIndex={0}
            onPointerDown={startDividerDrag}
            onPointerMove={moveDivider}
            onPointerUp={endDividerDrag}
            onPointerCancel={endDividerDrag}
            onKeyDown={nudgeDivider}
          >
            <GripVertical size={15} aria-hidden="true" />
          </div>
        )}
        {showLivePreview && (
          <section
            id="live-preview-pane"
            className={s.livePreviewPane}
            aria-labelledby="live-preview-title"
          >
            <header className={s.livePreviewHeader}>
              <div className={s.livePreviewHeading}>
                <h2 id="live-preview-title">Live preview</h2>
                <p role="status" aria-live="polite">
                  {previewError
                    ? "Pratinjau belum dapat dimuat."
                    : isPreparingPreview || dirty || saveDraft.isPending
                      ? "Menyimpan perubahan untuk pratinjau…"
                      : "Menampilkan draf kerja terbaru."}
                </p>
              </div>
              <div className={s.livePreviewActions}>
                {previewUrl && (
                  <>
                    <button
                      type="button"
                      className={s.previewAction}
                      onClick={() => void copyPreviewLink()}
                      disabled={isPreparingPreview}
                    >
                      <Copy size={13} /> Copy link
                    </button>
                    <a
                      className={s.previewAction}
                      href={previewUrl}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <ExternalLink size={13} /> Open in new tab
                    </a>
                  </>
                )}
              </div>
            </header>
            <div className={s.livePreviewViewport}>
              {previewError ? (
                <div className={s.previewMessage} role="alert">
                  <p>{previewError}</p>
                  <button
                    type="button"
                    className={s.button}
                    onClick={() => void openLivePreview()}
                    disabled={isPreparingPreview}
                  >
                    Retry
                  </button>
                </div>
              ) : isPreparingPreview && !previewUrl ? (
                <div className={s.previewMessage}>
                  <LoaderCircle size={20} className="animate-spin" /> Menyiapkan
                  pratinjau draf…
                </div>
              ) : previewUrl ? (
                <iframe
                  key={`${previewUrl}-${previewVersion}`}
                  className={s.livePreviewFrame}
                  src={`${previewUrl}?v=${previewVersion}`}
                  title="Public article preview"
                />
              ) : (
                <div className={s.previewMessage}>
                  Save the draft to preview it.
                </div>
              )}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
