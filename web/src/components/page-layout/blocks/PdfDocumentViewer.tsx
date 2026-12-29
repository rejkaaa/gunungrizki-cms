"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import type {
  PDFDocumentLoadingTask,
  PDFDocumentProxy,
  PDFPageProxy,
  RenderTask,
} from "pdfjs-dist";
import styles from "./PdfDocumentViewer.module.css";

type PdfDocumentViewerProps = {
  src: string;
  title: string;
  className?: string;
  landscape?: boolean;
};

function PdfPage({
  document,
  pageNumber,
  width,
  scrollRoot,
  landscape,
}: {
  document: PDFDocumentProxy;
  pageNumber: number;
  width: number;
  scrollRoot: RefObject<HTMLDivElement | null>;
  landscape: boolean;
}) {
  const frameRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [page, setPage] = useState<PDFPageProxy | null>(null);
  const [aspectRatio, setAspectRatio] = useState(landscape ? "297 / 210" : "210 / 297");
  const [nearViewport, setNearViewport] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setPage(null);
    setFailed(false);

    void document
      .getPage(pageNumber)
      .then((nextPage) => {
        if (cancelled) return;
        const viewport = nextPage.getViewport({ scale: 1 });
        setPage(nextPage);
        setAspectRatio(`${viewport.width} / ${viewport.height}`);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });

    return () => {
      cancelled = true;
    };
  }, [document, pageNumber]);

  useEffect(() => {
    const frame = frameRef.current;
    const root = scrollRoot.current;
    if (!frame || !root) return;
    if (typeof IntersectionObserver === "undefined") {
      setNearViewport(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) setNearViewport(true);
      },
      { root, rootMargin: "600px 0px" },
    );
    observer.observe(frame);
    return () => observer.disconnect();
  }, [scrollRoot]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!page || !nearViewport || width < 1 || !canvas) return;

    const context = canvas.getContext("2d");
    if (!context) {
      setFailed(true);
      return;
    }

    let cancelled = false;
    const unscaledViewport = page.getViewport({ scale: 1 });
    const viewport = page.getViewport({ scale: width / unscaledViewport.width });
    const outputScale = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.ceil(viewport.width * outputScale);
    canvas.height = Math.ceil(viewport.height * outputScale);

    let renderTask: RenderTask | null = null;
    try {
      renderTask = page.render({
        canvasContext: context,
        viewport,
        transform: outputScale === 1 ? undefined : [outputScale, 0, 0, outputScale, 0, 0],
        background: "#fff",
      });
      void renderTask.promise.catch(() => {
        if (!cancelled) setFailed(true);
      });
    } catch {
      setFailed(true);
    }

    return () => {
      cancelled = true;
      renderTask?.cancel();
    };
  }, [page, nearViewport, width]);

  return (
    <div ref={frameRef} className={styles.page} style={{ aspectRatio }}>
      {failed ? (
        <p className={styles.pageError}>Halaman PDF ini tidak dapat ditampilkan.</p>
      ) : (
        <canvas ref={canvasRef} className={styles.canvas} aria-label={`Halaman ${pageNumber}`} />
      )}
    </div>
  );
}

export default function PdfDocumentViewer({
  src,
  title,
  className,
  landscape = false,
}: PdfDocumentViewerProps) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [document, setDocument] = useState<PDFDocumentProxy | null>(null);
  const [loadState, setLoadState] = useState<"loading" | "ready" | "error">("loading");
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;

    const resize = () => setWidth(Math.max(1, viewport.clientWidth - 16));
    const observer = new ResizeObserver(resize);
    observer.observe(viewport);
    resize();
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    let cancelled = false;
    let loadingTask: PDFDocumentLoadingTask | null = null;
    setDocument(null);
    setLoadState("loading");
    setLoadError(null);

    const load = async () => {
      try {
        const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
        if (cancelled) return;
        pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.legacy.min.mjs";
        // The API is on another port during local demos. Load one normal CORS
        // response instead of PDF.js byte ranges, which some mobile browsers
        // or LAN proxies handle inconsistently.
        loadingTask = pdfjs.getDocument({ url: src, disableRange: true });
        const nextDocument = await loadingTask.promise;
        if (cancelled) {
          await loadingTask.destroy();
          return;
        }
        setDocument(nextDocument);
        setLoadState("ready");
      } catch (error) {
        console.error("Gagal memuat PDF Page Builder", error);
        if (!cancelled) {
          setLoadError(error instanceof Error ? error.message : String(error));
          setLoadState("error");
        }
      }
    };

    void load();
    return () => {
      cancelled = true;
      if (loadingTask) void loadingTask.destroy();
    };
  }, [src]);

  return (
    <div
      ref={viewportRef}
      className={`${styles.viewer} ${className ?? ""}`}
      role="region"
      aria-label={title}
      tabIndex={0}
    >
      {loadState === "loading" && <p className={styles.status}>Memuat dokumen…</p>}
      {loadState === "error" && (
        <p className={styles.status}>
          Dokumen PDF tidak dapat dimuat.
          {process.env.NODE_ENV === "development" && loadError && <><br />{loadError}</>}
        </p>
      )}
      {document && (
        <div className={styles.pages}>
          {Array.from({ length: document.numPages }, (_, index) => (
            <PdfPage
              key={`${src}-${index + 1}`}
              document={document}
              pageNumber={index + 1}
              width={width}
              scrollRoot={viewportRef}
              landscape={landscape}
            />
          ))}
        </div>
      )}
    </div>
  );
}
