import styles from "./PageLayoutRenderer.module.css";
import { PageImageLightbox } from "./PageImageLightbox";
import { OfficeLocator } from "./blocks/office-locator/OfficeLocator";
import { normalizeOfficeLocations } from "./blocks/office-locator/office-locations";
import { ArticleFeed, type ArticleFeedResult } from "./blocks/article-feed/ArticleFeed";
import { CompanyHistory, companyHistoryHasRenderableEntries } from "./blocks/company-history/CompanyHistory";
import { VisionMission, visionMissionHasContent } from "./blocks/vision-mission/VisionMission";
import PdfDocumentViewer from "./blocks/PdfDocumentViewer";
import type { CSSProperties } from "react";
import type {
  HydratedPageBuilderBlock,
  HydratedPageLayoutData,
  PageLayoutMedia,
} from "../../lib/page-layout";
import {
  AlertTriangle, BadgeCheck, BarChart3, Bell, CheckCircle2, CircleHelp,
  Clock, FileCheck, Handshake,
  HeartHandshake, Info, Landmark, Megaphone, PiggyBank, ShieldCheck, Star,
  Wallet,
} from "lucide-react";

/* eslint-disable @next/next/no-img-element -- Uploaded media already uses generated size variants. */

type PageLayoutRendererProps = {
  layout: HydratedPageLayoutData;
  mediaUrl: (
    media: Pick<PageLayoutMedia, "storedName">,
    size?: "thumb" | "medium" | "large",
  ) => string;
  pdfAssetUrl: (
    assetId: string,
    action: "preview" | "download",
  ) => string;
  preview?: boolean;
  scaleToFit?: boolean;
  articleFeeds?: Record<string, ArticleFeedResult>;
  articleFeedBasePath?: string;
};

function sectionFollowsWebsiteTheme(section: {
  themeMode?: "auto" | "manual";
  backgroundColor?: string;
  color?: string;
}) {
  if (section.themeMode === "auto" || section.themeMode === "manual") {
    return section.themeMode === "auto";
  }

  return section.backgroundColor?.trim().toLowerCase() === "#ffffff" &&
    section.color?.trim().toLowerCase() === "#263238";
}

function stringProp(props: Record<string, unknown>, key: string, fallback = "") {
  const value = props[key];
  return typeof value === "string" ? value : fallback;
}

function safePublicHref(value: string) {
  const href = value.trim();
  if ((href.startsWith("/") && !href.startsWith("//")) || /^(mailto|tel):/i.test(href)) return href;
  if (/^https?:\/\//i.test(href)) return href;
  return "";
}

const FEATURE_ICON_MAP = {
  "shield-check": ShieldCheck,
  wallet: Wallet,
  landmark: Landmark,
  "badge-check": BadgeCheck,
  clock: Clock,
  handshake: Handshake,
  "chart-no-axes-column-increasing": BarChart3,
  "file-check": FileCheck,
  "piggy-bank": PiggyBank,
  "circle-help": CircleHelp,
  star: Star,
  "heart-handshake": HeartHandshake,
};

const CALLOUT_ICON_MAP = {
  info: Info,
  "triangle-alert": AlertTriangle,
  "circle-check": CheckCircle2,
  megaphone: Megaphone,
  bell: Bell,
};

function numberProp(props: Record<string, unknown>, key: string, fallback: number) {
  const value = props[key];
  return typeof value === "number" ? value : fallback;
}

function borderRadiusProp(props: Record<string, unknown>) {
  const boundedRadius = (key: string, fallback = 0) => {
    const value = Number(props[key]);
    return Number.isFinite(value)
      ? Math.max(0, Math.min(96, Math.round(value)))
      : fallback;
  };
  const all = boundedRadius("borderRadius");

  if (stringProp(props, "borderRadiusMode", "all") !== "custom") {
    return `${all}px`;
  }

  return [
    boundedRadius("borderRadiusTopLeft", all),
    boundedRadius("borderRadiusTopRight", all),
    boundedRadius("borderRadiusBottomRight", all),
    boundedRadius("borderRadiusBottomLeft", all),
  ].map((radius) => `${radius}px`).join(" ");
}

function hasRoundedCorners(props: Record<string, unknown>) {
  const keys =
    stringProp(props, "borderRadiusMode", "all") === "custom"
      ? [
          "borderRadiusTopLeft",
          "borderRadiusTopRight",
          "borderRadiusBottomRight",
          "borderRadiusBottomLeft",
        ]
      : ["borderRadius"];
  return keys.some((key) => {
    const value = Number(props[key]);
    return Number.isFinite(value) && value > 0;
  });
}

function boundedNumberProp(
  props: Record<string, unknown>,
  key: string,
  fallback: number,
  min: number,
  max: number,
) {
  const value = Number(props[key]);
  return Number.isFinite(value)
    ? Math.max(min, Math.min(max, Math.round(value)))
    : fallback;
}

const TEXT_BLEND_MODES = [
  "normal",
  "multiply",
  "screen",
  "overlay",
  "darken",
  "lighten",
  "color-dodge",
  "color-burn",
  "hard-light",
  "soft-light",
  "difference",
  "exclusion",
  "hue",
  "saturation",
  "color",
  "luminosity",
] as const;

function textDesignStyle(props: Record<string, unknown>): CSSProperties {
  const strokeStyle = stringProp(props, "strokeStyle", "none");
  const stroke = ["solid", "dashed"].includes(strokeStyle)
    ? `${boundedNumberProp(props, "strokeWidth", 1, 0, 20)}px ${strokeStyle} ${stringProp(props, "strokeColor", "#263238")}`
    : "none";
  const requestedBlendMode = stringProp(props, "blendMode", "normal");
  const blendMode = TEXT_BLEND_MODES.includes(
    requestedBlendMode as (typeof TEXT_BLEND_MODES)[number],
  )
    ? requestedBlendMode
    : "normal";

  return {
    borderRadius: borderRadiusProp(props),
    backgroundColor:
      props.backgroundEnabled === true
        ? stringProp(props, "backgroundColor", "#ffffff")
        : "transparent",
    outline: stroke,
    outlineOffset: "0px",
    mixBlendMode: blendMode as CSSProperties["mixBlendMode"],
    filter:
      props.blurEnabled === true
        ? `blur(${boundedNumberProp(props, "blurRadius", 4, 0, 40)}px)`
        : "none",
    opacity: boundedNumberProp(props, "opacity", 100, 0, 100) / 100,
    transform: `translate(${boundedNumberProp(props, "offsetX", 0, -500, 500)}px, ${boundedNumberProp(props, "offsetY", 0, -500, 500)}px) rotate(${boundedNumberProp(props, "rotation", 0, -180, 180)}deg) skew(${boundedNumberProp(props, "skewX", 0, -80, 80)}deg, ${boundedNumberProp(props, "skewY", 0, -80, 80)}deg) scale(${boundedNumberProp(props, "scaleX", 100, 25, 200) / 100}, ${boundedNumberProp(props, "scaleY", 100, 25, 200) / 100})`,
    transformOrigin: "center",
  };
}

function imageEffectFilter(effect: string) {
  switch (effect) {
    case "grayscale":
      return "grayscale(1)";
    case "warm":
      return "sepia(0.38) saturate(1.16)";
    case "contrast":
      return "contrast(1.18) saturate(1.08)";
    default:
      return "none";
  }
}

function imageShapeClipPath(shape: string) {
  switch (shape) {
    case "circle": return "circle(50% at 50% 50%)";
    case "diamond": return "polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)";
    case "quarter": return "circle(100% at 100% 0%)";
    case "plus": return "polygon(35% 0%, 65% 0%, 65% 35%, 100% 35%, 100% 65%, 65% 65%, 65% 100%, 35% 100%, 35% 65%, 0% 65%, 0% 35%, 35% 35%)";
    case "flower": return "polygon(50% 0%, 62% 12%, 78% 5%, 82% 22%, 98% 28%, 88% 43%, 100% 56%, 83% 64%, 88% 82%, 69% 82%, 61% 100%, 48% 87%, 34% 100%, 27% 82%, 9% 84%, 14% 66%, 0% 55%, 13% 42%, 5% 25%, 23% 21%, 30% 4%, 44% 13%)";
    case "burst": return "polygon(50% 0%, 61% 22%, 82% 7%, 78% 31%, 100% 30%, 84% 48%, 100% 66%, 76% 67%, 82% 94%, 59% 78%, 50% 100%, 40% 78%, 18% 94%, 24% 68%, 0% 66%, 16% 49%, 0% 30%, 24% 31%, 18% 7%, 40% 22%)";
    case "triangle": return "polygon(0% 0%, 0% 100%, 100% 100%)";
    case "steps": return "polygon(0% 0%, 34% 0%, 34% 34%, 67% 34%, 67% 67%, 100% 67%, 100% 100%, 0% 100%)";
    case "octagon": return "polygon(30% 0%, 70% 0%, 100% 30%, 100% 70%, 70% 100%, 30% 100%, 0% 70%, 0% 30%)";
    case "cross": return "polygon(38% 0%, 62% 0%, 62% 38%, 100% 38%, 100% 62%, 62% 62%, 62% 100%, 38% 100%, 38% 62%, 0% 62%, 0% 38%, 38% 38%)";
    case "squircle": return "inset(0 round 28%)";
    case "bowtie": return "polygon(0% 0%, 100% 25%, 100% 75%, 0% 100%, 18% 50%)";
    default: return "none";
  }
}

function imageAspectRatioStyle(ratio: string) {
  const normalizedRatio = ["1:1", "2:3", "3:2"].includes(ratio)
    ? ratio
    : "1:1";
  const dimensions = normalizedRatio === "2:3"
    ? { width: "min(100cqw, 66.6667cqh)", height: "min(100cqh, 150cqw)" }
    : normalizedRatio === "3:2"
      ? { width: "min(100cqw, 150cqh)", height: "min(100cqh, 66.6667cqw)" }
      : { width: "min(100cqw, 100cqh)", height: "min(100cqh, 100cqw)" };
  return {
    ...dimensions,
    aspectRatio: normalizedRatio.replace(":", " / "),
  };
}

function mediaProp(props: Record<string, unknown>, key = "media") {
  const value = props[key];
  return value && typeof value === "object" ? (value as PageLayoutMedia) : null;
}

function mediaListProp(props: Record<string, unknown>) {
  return Array.isArray(props.mediaItems)
    ? (props.mediaItems as PageLayoutMedia[])
    : [];
}

function formFields(props: Record<string, unknown>) {
  const fields = props.fields;
  if (!Array.isArray(fields)) return [];
  return fields.flatMap((field) => {
    if (!field || typeof field !== "object") return [];
    const item = field as Record<string, unknown>;
    if (
      typeof item.name !== "string" ||
      typeof item.label !== "string" ||
      typeof item.type !== "string"
    ) {
      return [];
    }
    return [{
      name: item.name,
      label: item.label,
      type: item.type,
      required: item.required === true,
    }];
  });
}

function getVideoEmbed(url: string) {
  try {
    const parsed = new URL(url, "https://gunungrizki.local");
    const hostname = parsed.hostname.replace(/^www\./, "");
    if (hostname === "youtu.be") {
      const videoId = parsed.pathname.split("/").filter(Boolean)[0];
      return videoId && /^[a-zA-Z0-9_-]+$/.test(videoId)
        ? { kind: "embed" as const, src: `https://www.youtube-nocookie.com/embed/${videoId}` }
        : null;
    }
    if (hostname === "youtube.com" || hostname === "m.youtube.com") {
      const videoId = parsed.searchParams.get("v") ?? parsed.pathname.split("/").filter(Boolean).at(-1);
      return videoId && /^[a-zA-Z0-9_-]+$/.test(videoId)
        ? { kind: "embed" as const, src: `https://www.youtube-nocookie.com/embed/${videoId}` }
        : null;
    }
    if (hostname === "vimeo.com") {
      const videoId = parsed.pathname.split("/").filter(Boolean).at(-1);
      return videoId && /^\d+$/.test(videoId)
        ? { kind: "embed" as const, src: `https://player.vimeo.com/video/${videoId}` }
        : null;
    }
    if (/\.(mp4|webm)$/i.test(parsed.pathname)) {
      return { kind: "file" as const, src: url };
    }
  } catch {
    return null;
  }
  return null;
}

/** Animasi masuk umum di pembungkus blok. Text, image, dan button menganimasikan isinya sendiri. */
function blockEntrance(block: { component: string; props: Record<string, unknown> }) {
  if (["text", "image", "button", "spacer"].includes(block.component)) return undefined;
  const animation = stringProp(block.props, "animation", "none");
  return ["fade", "rise", "zoom"].includes(animation) ? animation : undefined;
}

function BlockContent({
  block,
  mediaUrl,
  pdfAssetUrl,
  preview,
  articleFeeds,
  articleFeedBasePath,
}: {
  block: HydratedPageBuilderBlock;
  mediaUrl: PageLayoutRendererProps["mediaUrl"];
  pdfAssetUrl: PageLayoutRendererProps["pdfAssetUrl"];
  preview: boolean;
  articleFeeds?: PageLayoutRendererProps["articleFeeds"];
  articleFeedBasePath: string;
}) {
  const { component, props } = block;

  if (component === "heading") {
    const text = stringProp(props, "text").trim();
    if (!text) return null;
    const level = Math.max(1, Math.min(4, numberProp(props, "level", 2)));
    const Tag = `h${level}` as "h1" | "h2" | "h3" | "h4";
    const headingLevelClass = styles[`headingLevel${level}`];
    const align = stringProp(props, "align", "left");
    return (
      <Tag
        className={`${styles.heading} ${headingLevelClass}`}
        style={{ textAlign: align as "left" | "center" | "right" }}
      >
        {text}
      </Tag>
    );
  }

  if (component === "text") {
    const html = stringProp(props, "html");
    const size = stringProp(props, "size", "medium");
    const sizeClass =
      size === "small"
        ? styles.textSmall
        : size === "large"
          ? styles.textLarge
          : styles.textMedium;
    return html ? (
      <div
        className={styles.textMotion}
        data-animation={stringProp(props, "animation", "none")}
        style={{
          "--text-animation-duration": `${boundedNumberProp(props, "animationDuration", 600, 100, 3000)}ms`,
        } as CSSProperties}
      >
        <div
          className={`${styles.text} ${sizeClass}`}
          style={{
            textAlign: stringProp(props, "align", "left") as "left" | "center" | "right",
            ...textTypographyStyle(props),
          }}
          dangerouslySetInnerHTML={{ __html: html }}
        />
      </div>
    ) : null;
  }

  if (component === "image") {
    const media = mediaProp(props);
    if (!media) return null;
    const animation = stringProp(props, "animation", "none");
    const isCustomShape = stringProp(props, "imageDisplayMode") === "shape";
    const imageShape = stringProp(props, "imageShape", "rectangle");
    const imageStyle: CSSProperties = {
      objectFit: stringProp(props, "fit", "cover") === "contain" ? "contain" : "cover",
      filter: imageEffectFilter(stringProp(props, "imageEffect", "none")),
      opacity: boundedNumberProp(props, "opacity", 100, 0, 100) / 100,
      transform: `rotate(${boundedNumberProp(props, "rotation", 0, -180, 180)}deg) scale(${boundedNumberProp(props, "scale", 100, 25, 200) / 100})`,
    };
    const duration = boundedNumberProp(props, "animationDuration", 600, 100, 3000);
    return (
      <figure className={styles.imageFigure}>
        <div
          className={styles.imageStage}
          data-animation={animation}
          style={{
            "--image-animation-duration": `${duration}ms`,
          } as CSSProperties}
        >
          <div className={styles.imageMaskHolder}>
            <div
              className={styles.imageMask}
              style={{
                ...(isCustomShape && imageShape !== "rectangle"
                  ? imageAspectRatioStyle(stringProp(props, "imageAspectRatio", "1:1"))
                  : { width: "100%", height: "100%" }),
                borderRadius: borderRadiusProp(props),
                clipPath: isCustomShape ? imageShapeClipPath(imageShape) : undefined,
              }}
            >
              {props.lightbox === true ? (
                <PageImageLightbox
                  src={mediaUrl(media, "large")}
                  alt={stringProp(props, "alt", media.alt ?? "")}
                  className={styles.image}
                  style={imageStyle}
                />
              ) : (
                <img
                  src={mediaUrl(media, "large")}
                  alt={stringProp(props, "alt", media.alt ?? "")}
                  width={1600}
                  height={1000}
                  loading="lazy"
                  className={styles.image}
                  style={imageStyle}
                />
              )}
              {props.overlay === true && <span className={styles.imageOverlay} aria-hidden="true" />}
            </div>
          </div>
        </div>
        {stringProp(props, "caption") && (
          <figcaption className={styles.caption}>{stringProp(props, "caption")}</figcaption>
        )}
      </figure>
    );
  }

  if (component === "split") {
    const media = mediaProp(props);
    const html = stringProp(props, "html");
    if (!media && !html) return null;
    const image = media ? (
      <img
        src={mediaUrl(media, "large")}
        alt={media.alt ?? ""}
        width={1600}
        height={1000}
        loading="lazy"
        className={styles.splitImage}
      />
    ) : null;
    const text = html ? (
      <div className={styles.text} dangerouslySetInnerHTML={{ __html: html }} />
    ) : null;

    return (
      <div className={styles.split}>
        {stringProp(props, "imageSide", "left") === "right" ? (
          <>{text}{image}</>
        ) : (
          <>{image}{text}</>
        )}
      </div>
    );
  }

  if (component === "cta") {
    const label = stringProp(props, "label").trim();
    const href = stringProp(props, "href").trim();
    if (!label || !href) return null;
    const description = stringProp(props, "description");
    const link = href.startsWith("/") ? (
      <a href={preview ? undefined : href} className={styles.ctaLink}>{label}</a>
    ) : (
      <a href={preview ? undefined : href} className={styles.ctaLink}>
        {label}
      </a>
    );
    return (
      <div className={styles.cta}>
        {description && <p>{description}</p>}
        {link}
      </div>
    );
  }

  if (component === "button") {
    const label = stringProp(props, "label").trim();
    const href = stringProp(props, "href").trim();
    if (!label) return null;
    const animation = stringProp(props, "animation", "none");
    const duration = boundedNumberProp(props, "animationDuration", 600, 100, 3000);
    const buttonContent = href && !preview ? (
      <a
        href={href}
        className={styles.buttonLink}
        style={{
          borderRadius: borderRadiusProp(props),
          fontSize: `${boundedNumberProp(props, "fontSize", 12, 8, 48)}px`,
          opacity: boundedNumberProp(props, "opacity", 100, 0, 100) / 100,
          transform: `rotate(${boundedNumberProp(props, "rotation", 0, -180, 180)}deg) scale(${boundedNumberProp(props, "scaleX", 100, 25, 200) / 100}, ${boundedNumberProp(props, "scaleY", 100, 25, 200) / 100})`,
        }}
      >
        {label}
      </a>
    ) : (
      <span
        className={styles.buttonLink}
        aria-disabled="true"
        title={href ? undefined : "Tautan tombol belum diatur di CMS"}
        style={{
          borderRadius: borderRadiusProp(props),
          fontSize: `${boundedNumberProp(props, "fontSize", 12, 8, 48)}px`,
          opacity: boundedNumberProp(props, "opacity", 100, 0, 100) / 100,
          transform: `rotate(${boundedNumberProp(props, "rotation", 0, -180, 180)}deg) scale(${boundedNumberProp(props, "scaleX", 100, 25, 200) / 100}, ${boundedNumberProp(props, "scaleY", 100, 25, 200) / 100})`,
        }}
      >
        {label}
      </span>
    );
    return (
      <div
        className={styles.buttonStage}
        data-style={stringProp(props, "buttonStyle", "primary")}
        data-layout={stringProp(props, "buttonLayout", "fill")}
        data-animation={animation}
        style={{ "--button-animation-duration": `${duration}ms` } as CSSProperties}
      >
        {buttonContent}
      </div>
    );
  }

  if (component === "video") {
    const video = getVideoEmbed(stringProp(props, "url"));
    if (!video) return null;
    return video.kind === "file" ? (
      <video className={styles.video} controls preload="metadata" src={video.src} />
    ) : (
      <iframe
        className={styles.video}
        src={video.src}
        title="Video halaman"
        loading="lazy"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin"
      />
    );
  }

  if (component === "pdf-viewer") {
    const assetId = stringProp(props, "assetId");
    if (!assetId) return null;

    const title = stringProp(props, "title") || "Dokumen PDF";
    const previewUrl = pdfAssetUrl(assetId, "preview");

    const landscape = stringProp(props, "orientation", "portrait") === "landscape";

    return (
      <div className={`${styles.pdfViewer} ${landscape ? styles.pdfLandscape : ""}`}>
        <PdfDocumentViewer
          className={styles.pdfFrame}
          src={previewUrl}
          title={title}
          landscape={landscape}
        />
      </div>
    );
  }

  if (component === "office-locations") {
    return (
      <OfficeLocator
        title={stringProp(props, "title", "Jaringan Kantor")}
        description={stringProp(props, "description")}
        locations={normalizeOfficeLocations(props.locations)}
        preview={preview}
      />
    );
  }

  if (component === "article-feed") {
    const categorySlug = stringProp(props, "categorySlug").trim();
    return (
      <ArticleFeed
        categorySlug={categorySlug}
        title={stringProp(props, "title", "Artikel terbaru")}
        description={stringProp(props, "description")}
        result={categorySlug ? articleFeeds?.[categorySlug] : null}
        basePath={articleFeedBasePath}
        mediaUrl={mediaUrl}
        preview={preview}
      />
    );
  }

  if (component === "company-history") {
    return (
      <CompanyHistory
        props={props}
        headingId={`company-history-${block.id}`}
        mediaUrl={(media) => media.storedName ? mediaUrl(media, "large") : null}
      />
    );
  }

  if (component === "vision-mission") {
    return (
      <VisionMission
        props={props}
        headingId={`vision-mission-${block.id}`}
        mediaUrl={(media) => (media.storedName ? mediaUrl(media, "large") : null)}
      />
    );
  }

  if (component === "form") {
    const actionUrl = stringProp(props, "actionUrl").trim();
    const fields = formFields(props);
    if (!fields.length) return null;
    const canSubmit = !preview && Boolean(actionUrl);
    const consentEnabled = props.consentEnabled === true;
    const consentText = stringProp(props, "consentText").trim();
    const privacyUrl = safePublicHref(stringProp(props, "privacyUrl")) || "/kebijakan-privasi";
    const content = (
      <>
        {fields.map((field) => (
          <label key={field.name} className={styles.formField}>
            <span>{field.label}</span>
            {field.type === "textarea" ? (
              <textarea name={field.name} required={field.required} rows={4} />
            ) : (
              <input
                name={field.name}
                type={field.type === "email" || field.type === "tel" ? field.type : "text"}
                required={field.required}
              />
            )}
          </label>
        ))}
        {consentEnabled && (
          <label className={styles.formConsent}>
            <input type="checkbox" name="persetujuan_data" value="ya" required />
            <span>
              {consentText || "Saya menyetujui data saya diproses untuk menanggapi permintaan ini sesuai"}{" "}
              <a href={privacyUrl} target="_blank" rel="noopener noreferrer">Kebijakan Privasi</a>.
            </span>
          </label>
        )}
        {!actionUrl && !preview && (
          <p className={styles.formNotice}>
            Formulir ini belum dapat dikirim. Atur alamat tujuan di CMS.
          </p>
        )}
        <button
          type={canSubmit ? "submit" : "button"}
          className={styles.ctaLink}
          disabled={!canSubmit}
          title={actionUrl ? undefined : "Alamat tujuan formulir belum diatur di CMS"}
        >
          {stringProp(props, "submitLabel", "Kirim")}
        </button>
      </>
    );
    return canSubmit ? (
      <form action={actionUrl} method="post" className={styles.form}>{content}</form>
    ) : (
      <div className={styles.form} role="group" aria-label="Formulir kontak">{content}</div>
    );
  }

  if (component === "accordion") {
    const items = Array.isArray(props.items)
      ? props.items.filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === "object")
      : [];
    if (!items.length) return null;
    const groupName = stringProp(props, "mode", "single") === "single"
      ? `page-faq-${block.id}`
      : undefined;
    return (
      <div className={`${styles.accordion} ${stringProp(props, "style", "bordered") === "card" ? styles.accordionCards : ""}`}>
        {stringProp(props, "title") && <h2 className={styles.accordionTitle}>{stringProp(props, "title")}</h2>}
        <div className={styles.accordionItems}>
          {items.map((item, index) => (
            <details className={styles.accordionItem} key={String(item.id ?? index)} name={groupName}>
              <summary>
                <span>{stringProp(item, "question", "Pertanyaan")}</span>
                <span className={styles.accordionMark} aria-hidden="true" />
              </summary>
              {stringProp(item, "answer") && (
                <div className={styles.accordionAnswer} dangerouslySetInnerHTML={{ __html: stringProp(item, "answer") }} />
              )}
            </details>
          ))}
        </div>
      </div>
    );
  }

  if (component === "feature-card") {
    const iconKey = stringProp(props, "icon", "shield-check") as keyof typeof FEATURE_ICON_MAP;
    const FeatureIcon = FEATURE_ICON_MAP[iconKey] ?? ShieldCheck;
    const media = mediaProp(props);
    const href = safePublicHref(stringProp(props, "href"));
    return (
      <article className={`${styles.featureCard} ${styles[`featureCard${stringProp(props, "elevation", "subtle").replace(/^./, (letter) => letter.toUpperCase())}`] ?? ""}`}>
        {media && <img className={styles.featureCardImage} src={mediaUrl(media, "medium")} alt={media.alt ?? ""} loading="lazy" />}
        <div className={styles.featureCardBody}>
          <div className={styles.featureCardMeta}>
            <FeatureIcon className={styles.featureCardIcon} size={20} strokeWidth={1.8} aria-hidden="true" />
            {stringProp(props, "badge") && <span className={styles.featureCardBadge}>{stringProp(props, "badge")}</span>}
          </div>
          {stringProp(props, "title") && <h3>{stringProp(props, "title")}</h3>}
          {stringProp(props, "description") && <div className={styles.featureCardDescription} dangerouslySetInnerHTML={{ __html: stringProp(props, "description") }} />}
          {stringProp(props, "ctaLabel") && href && (preview ? <span className={styles.featureCardAction}>{stringProp(props, "ctaLabel")} <span aria-hidden="true">→</span></span> : <a className={styles.featureCardAction} href={href}>{stringProp(props, "ctaLabel")} <span aria-hidden="true">→</span></a>)}
        </div>
      </article>
    );
  }

  if (component === "callout") {
    const iconKey = stringProp(props, "icon", "info") as keyof typeof CALLOUT_ICON_MAP;
    const CalloutIcon = CALLOUT_ICON_MAP[iconKey] ?? Info;
    const href = safePublicHref(stringProp(props, "href"));
    return (
      <aside className={`${styles.callout} ${styles[`callout${stringProp(props, "variant", "info").replace(/^./, (letter) => letter.toUpperCase())}`] ?? ""}`}>
        <CalloutIcon className={styles.calloutIcon} size={22} strokeWidth={1.8} aria-hidden="true" />
        <div className={styles.calloutCopy}>
          {stringProp(props, "title") && <h3>{stringProp(props, "title")}</h3>}
          {stringProp(props, "message") && <div className={styles.calloutMessage} dangerouslySetInnerHTML={{ __html: stringProp(props, "message") }} />}
        </div>
        {stringProp(props, "actionLabel") && href && (preview ? <span className={styles.calloutAction}>{stringProp(props, "actionLabel")} <span aria-hidden="true">→</span></span> : <a className={styles.calloutAction} href={href}>{stringProp(props, "actionLabel")} <span aria-hidden="true">→</span></a>)}
      </aside>
    );
  }

  if (component === "line") {
    return <div aria-hidden="true" className={`${styles.line} ${stringProp(props, "style") === "dashed" ? styles.lineDashed : ""}`} />;
  }

  if (component === "shape") {
    const shape = stringProp(props, "shape", "rectangle");
    return (
      <div
        aria-hidden="true"
        className={styles.shape}
        style={{
          backgroundColor: stringProp(props, "fill", "#dce4e8"),
          borderRadius: hasRoundedCorners(props)
            ? borderRadiusProp(props)
            : shape === "circle"
              ? "50%"
              : shape === "pill"
                ? "999px"
                : "0",
        }}
      />
    );
  }

  if (component === "gallery") {
    const items = mediaListProp(props);
    if (!items.length) return null;
    return (
      <div
        className={styles.gallery}
        style={{ borderRadius: borderRadiusProp(props), overflow: "hidden" }}
      >
        {items.map((media) => (
          <img
            key={media.id}
            src={mediaUrl(media, "large")}
            alt={media.alt ?? ""}
            width={1600}
            height={1000}
            loading="lazy"
            className={styles.galleryImage}
            style={{ borderRadius: borderRadiusProp(props) }}
          />
        ))}
      </div>
    );
  }

  return <div aria-hidden="true" className={styles.spacer} />;
}

const TEXT_FONT_FAMILIES: Record<string, string> = {
  archivo: "Archivo, sans-serif",
  mono: '"DM Mono", monospace',
  serif: "Georgia, serif",
};

function optionalBounded(props: Record<string, unknown>, key: string, min: number, max: number) {
  const raw = props[key];
  if (raw === undefined || raw === null || raw === "") return undefined;
  const value = Number(raw);
  return Number.isFinite(value) ? Math.max(min, Math.min(max, value)) : undefined;
}

// Tipografi dasar blok teks dari page builder: ukuran px, tinggi baris %, spasi huruf % dan font situs.
function textTypographyStyle(props: Record<string, unknown>): CSSProperties {
  const fontSize = optionalBounded(props, "fontSize", 8, 200);
  const lineHeight = optionalBounded(props, "lineHeight", 80, 250);
  const letterSpacing = optionalBounded(props, "letterSpacing", -10, 50);
  const fontFamily = TEXT_FONT_FAMILIES[String(props.fontFamily ?? "")];
  return {
    ...(fontSize !== undefined ? { fontSize: `${fontSize}px` } : {}),
    ...(lineHeight !== undefined ? { lineHeight: lineHeight / 100 } : {}),
    ...(letterSpacing !== undefined ? { letterSpacing: `${letterSpacing / 100}em` } : {}),
    ...(fontFamily ? { fontFamily } : {}),
  };
}

export function PageLayoutRenderer({
  layout,
  mediaUrl,
  pdfAssetUrl,
  preview = false,
  scaleToFit = false,
  articleFeeds,
  articleFeedBasePath = "/penghargaan",
}: PageLayoutRendererProps) {
  return (
    <div
      className={styles.pageLayoutContainer}
      onClickCapture={
        preview
          ? (event) => {
              if ((event.target as HTMLElement).closest("a")) {
                event.preventDefault();
              }
            }
          : undefined
      }
    >
      <div className={styles.pageLayout}>
        {layout.sections.map((section) => {
          const blocks = section.blocks.filter(
            (block) =>
              (block.component !== "company-history" ||
                companyHistoryHasRenderableEntries(block.props)) &&
              (block.component !== "vision-mission" ||
                visionMissionHasContent(block.props)),
          );
          if (!blocks.length) return null;
          const standaloneArticleFeed =
            blocks.length === 1 && blocks[0].component === "article-feed"
              ? blocks[0]
              : null;
          const sectionPadding = section.padding ?? 13;
          const desktopRows = standaloneArticleFeed
            ? Math.max(1, standaloneArticleFeed.y + 1)
            : Math.max(1, section.minRows);
          const mobileRows = standaloneArticleFeed
            ? Math.max(
                1,
                (standaloneArticleFeed.mobile?.y ?? standaloneArticleFeed.y) + 1,
              )
            : Math.max(1, section.mobileMinRows ?? section.minRows);
          const followsWebsiteTheme = sectionFollowsWebsiteTheme(section);
          const sectionBackground = section.backgroundColor ?? "#ffffff";
          const sectionColor = section.color ?? "#263238";

          return (
            <section
              key={section.id}
              className={`${styles.section} ${scaleToFit ? styles.scaledSection : ""}`}
              style={{
                padding: `${sectionPadding}px`,
                backgroundColor: followsWebsiteTheme
                  ? "var(--rz-bg, #ffffff)"
                  : sectionBackground,
                color: followsWebsiteTheme
                  ? "var(--rz-ink, #263238)"
                  : sectionColor,
                "--page-ink": followsWebsiteTheme
                  ? "var(--gr-ink, #263238)"
                  : sectionColor,
                "--page-muted": followsWebsiteTheme
                  ? "var(--gr-ink-2, #4a5a50)"
                  : `color-mix(in srgb, ${sectionColor} 78%, ${sectionBackground})`,
                "--page-surface": followsWebsiteTheme
                  ? "var(--gr-bg, #ffffff)"
                  : sectionBackground,
                "--page-surface-raised": followsWebsiteTheme
                  ? "var(--gr-bg-2, #f1f4ef)"
                  : `color-mix(in srgb, ${sectionBackground} 90%, ${sectionColor})`,
                "--page-line": followsWebsiteTheme
                  ? "var(--gr-hair, rgba(27, 42, 34, 0.16))"
                  : `color-mix(in srgb, ${sectionColor} 22%, transparent)`,
                "--ink": "var(--page-ink)",
                "--line": "var(--page-line)",
                "--section-desktop-rows": desktopRows,
                "--section-mobile-rows": mobileRows,
                "--section-padding": `${sectionPadding}px`,
                "--section-desktop-min-height": `${desktopRows * 51 + 2 * sectionPadding}px`,
                "--section-mobile-min-height": `${mobileRows * 51 + 2 * sectionPadding}px`,
              } as CSSProperties}
            >
              {blocks.map((block) => (
                <div
                  key={block.id}
                  className={`${styles.block} ${block.component === "text" ? styles.textBlock : block.component === "heading" ? styles.headingBlock : ""} ${block.component === "article-feed" ? styles.articleFeedBlock : ""} ${block.component === "company-history" || block.component === "vision-mission" ? styles.companyHistoryBlock : ""}`}
                  data-block-animation={blockEntrance(block)}
                  data-vertical-align={
                    block.component === "text" || block.component === "heading"
                      ? stringProp(block.props, "verticalAlign", "top")
                      : undefined
                  }
                  style={{
                    borderRadius: borderRadiusProp(block.props),
                    ...(hasRoundedCorners(block.props) &&
                    !["text", "heading", "button", "image", "gallery"].includes(
                      block.component,
                    )
                      ? { overflow: "hidden" }
                      : {}),
                    ...(blockEntrance(block)
                      ? {
                          "--block-animation-duration": `${boundedNumberProp(block.props, "animationDuration", 600, 100, 3000)}ms`,
                        }
                      : {}),
                    "--desktop-column": block.x + 1,
                    "--desktop-row": block.y + 1,
                    "--desktop-width": Math.max(1, block.w),
                    "--desktop-height": Math.max(1, block.h),
                    "--desktop-layer": block.zIndex ?? 1,
                    "--mobile-column": (block.mobile?.x ?? 0) + 1,
                    "--mobile-row": (block.mobile?.y ?? block.y) + 1,
                    "--mobile-width": Math.max(1, block.mobile?.w ?? Math.min(8, block.w)),
                    "--mobile-height": Math.max(1, block.mobile?.h ?? block.h),
                    "--mobile-layer": block.mobile?.zIndex ?? block.zIndex ?? 1,
                    ...(block.component === "text"
                      ? textDesignStyle(block.props)
                      : {}),
                  } as CSSProperties}
                >
                  <BlockContent
                    block={block}
                    mediaUrl={mediaUrl}
                    pdfAssetUrl={pdfAssetUrl}
                    preview={preview}
                    articleFeeds={articleFeeds}
                    articleFeedBasePath={articleFeedBasePath}
                  />
                </div>
              ))}
            </section>
          );
        })}
      </div>
    </div>
  );
}
