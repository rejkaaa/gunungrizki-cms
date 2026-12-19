import type { CSSProperties } from "react";
import {
  Columns2,
  BadgeCheck,
  HelpCircle,
  Image as ImageIcon,
  FileText,
  History,
  Link2,
  Megaphone,
  MapPin,
  Minus,
  Newspaper,
  Shapes,
  Type,
  Video,
} from "lucide-react";
import {
  ACTIVE_BLOCK_TYPES,
  type ActivePageBlockType,
  type PageBlockProps,
  type PageBlockType,
} from "@/features/pages/page-layout";
import type { Media } from "@/features/posts/usePosts";
import { COMPANY_HISTORY_DEFAULT_PROPS } from "./company-history";

export type ToolDefinition<TType extends PageBlockType = PageBlockType> = {
  type: TType;
  label: string;
  description: string;
  icon: typeof Type;
  width: number;
  height: number;
  minWidth: number;
  props: PageBlockProps;
};

export const TOOL_DEFINITIONS: ToolDefinition[] = [
  {
    type: "text",
    label: "Text",
    description: "Tulis langsung pada kanvas.",
    icon: Type,
    width: 6,
    height: 1,
    minWidth: 1,
    props: {
      html: "",
      align: "left",
      verticalAlign: "top",
      size: "medium",
      manualHeight: false,
      backgroundEnabled: false,
      backgroundColor: "#ffffff",
      strokeStyle: "none",
      strokeColor: "#263238",
      strokeWidth: 1,
      blendMode: "normal",
      blurEnabled: false,
      blurRadius: 4,
      opacity: 100,
      rotation: 0,
      scaleX: 100,
      scaleY: 100,
      offsetX: 0,
      offsetY: 0,
      skewX: 0,
      skewY: 0,
      animation: "none",
      animationDuration: 600,
    },
  },
  {
    type: "image",
    label: "Image",
    description: "Pilih gambar dari pustaka media.",
    icon: ImageIcon,
    width: 12,
    height: 8,
    minWidth: 1,
    props: {
      mediaId: "",
      alt: "",
      caption: "",
      fit: "cover",
      imageDisplayMode: "fill",
      imageShape: "circle",
      imageAspectRatio: "1:1",
      imageEffect: "none",
      overlay: false,
      lightbox: false,
      opacity: 100,
      rotation: 0,
      scale: 100,
      animation: "none",
      animationDuration: 600,
      borderRadiusMode: "all",
      borderRadius: 0,
      borderRadiusTopLeft: 0,
      borderRadiusTopRight: 0,
      borderRadiusBottomRight: 0,
      borderRadiusBottomLeft: 0,
      media: null,
    },
  },
  {
    type: "button",
    label: "Button",
    description: "Tautan tindakan dengan label yang dapat diedit langsung.",
    icon: Link2,
    width: 6,
    height: 2,
    minWidth: 1,
    props: {
      label: "Button",
      href: "",
      buttonStyle: "primary",
      buttonLayout: "fill",
      fontSize: 12,
      opacity: 100,
      rotation: 0,
      scaleX: 100,
      scaleY: 100,
      animation: "none",
      animationDuration: 600,
      borderRadiusMode: "all",
      borderRadius: 48,
      borderRadiusTopLeft: 48,
      borderRadiusTopRight: 48,
      borderRadiusBottomRight: 48,
      borderRadiusBottomLeft: 48,
    },
  },
  {
    type: "video",
    label: "Video",
    description: "Sematkan video YouTube atau file MP4/WebM.",
    icon: Video,
    width: 16,
    height: 9,
    minWidth: 1,
    props: {
      url: "",
      borderRadiusMode: "all",
      borderRadius: 0,
      borderRadiusTopLeft: 0,
      borderRadiusTopRight: 0,
      borderRadiusBottomRight: 0,
      borderRadiusBottomLeft: 0,
    },
  },
  {
    type: "pdf-viewer",
    label: "PDF document",
    description: "Tampilkan PDF langsung di halaman publik.",
    icon: FileText,
    width: 24,
    height: 18,
    minWidth: 8,
    props: {
      title: "Dokumen kebijakan",
      assetId: "",
      filename: "",
      orientation: "portrait",
    },
  },
  {
    type: "office-locations",
    label: "Office locations",
    description: "Daftar kantor dengan peta dan petunjuk arah.",
    icon: MapPin,
    width: 24,
    height: 27,
    minWidth: 12,
    props: {
      title: "Jaringan Kantor",
      description: "Temukan kantor BPR Gunung Rizki untuk mendapatkan informasi dan layanan perbankan.",
      locations: [
        {
          id: "kantor-pusat",
          name: "Kantor Pusat",
          address: "Jl. Soekarno Hatta No. 132, Semarang",
          latitude: "",
          longitude: "",
          hours: "",
          whatsapp: "6281226620088",
        },
      ],
    },
  },
  {
    type: "form",
    label: "Form",
    description: "Formulir publik dengan alamat tujuan pengiriman.",
    icon: Columns2,
    width: 12,
    height: 10,
    minWidth: 1,
    props: {
      actionUrl: "",
      submitLabel: "Kirim",
      fields: [
        { name: "nama", label: "Nama lengkap", type: "text", required: true },
        { name: "email", label: "Email", type: "email", required: true },
        { name: "pesan", label: "Pesan", type: "textarea", required: true },
      ],
    },
  },
  {
    type: "line",
    label: "Divider",
    description: "Pemisah tipis untuk mengelompokkan konten.",
    icon: Minus,
    width: 24,
    height: 1,
    minWidth: 1,
    props: { style: "solid" },
  },
  {
    type: "shape",
    label: "Shape",
    description: "Aksen persegi, lingkaran, atau kapsul.",
    icon: Shapes,
    width: 6,
    height: 4,
    minWidth: 1,
    props: { shape: "rectangle", fill: "#dce4e8" },
  },
  {
    type: "accordion",
    label: "Accordion / FAQ",
    description: "Daftar pertanyaan dan jawaban yang dapat dibuka pengunjung.",
    icon: HelpCircle,
    width: 16,
    height: 7,
    minWidth: 4,
    props: {
      title: "Pertanyaan yang sering diajukan",
      mode: "single",
      style: "bordered",
      items: [
        { id: "faq-1", question: "Bagaimana cara mengajukan produk?", answer: "Hubungi layanan nasabah kami untuk mendapatkan informasi dan bantuan pengajuan." },
        { id: "faq-2", question: "Dokumen apa yang perlu disiapkan?", answer: "Persyaratan disesuaikan dengan produk yang dipilih. Silakan hubungi petugas kami." },
      ],
    },
  },
  {
    type: "feature-card",
    label: "Feature card",
    description: "Sorot manfaat produk dengan ikon, badge, dan tautan tindakan.",
    icon: BadgeCheck,
    width: 8,
    height: 6,
    minWidth: 4,
    props: {
      icon: "shield-check",
      mediaId: "",
      media: null,
      badge: "Keunggulan",
      title: "Layanan yang terpercaya",
      description: "Kami membantu Anda memilih layanan perbankan sesuai kebutuhan.",
      href: "",
      ctaLabel: "Pelajari lebih lanjut",
      elevation: "subtle",
    },
  },
  {
    type: "callout",
    label: "Callout / announcement",
    description: "Tampilkan informasi penting, peringatan, atau promosi.",
    icon: Megaphone,
    width: 16,
    height: 4,
    minWidth: 4,
    props: {
      variant: "info",
      icon: "info",
      title: "Informasi untuk nasabah",
      message: "Hubungi layanan kami jika Anda membutuhkan informasi lebih lanjut.",
      href: "",
      actionLabel: "Hubungi kami",
    },
  },
  {
    type: "article-feed",
    label: "Article feed",
    description: "Tampilkan artikel terbit terbaru dari kategori CMS.",
    icon: Newspaper,
    width: 24,
    height: 19,
    minWidth: 8,
    props: {
      categorySlug: "",
      title: "Artikel terbaru",
      description: "",
    },
  },
  {
    type: "company-history",
    label: "Company history",
    description: "Kronologi tonggak perusahaan dengan foto per tahun.",
    icon: History,
    width: 24,
    height: 24,
    minWidth: 12,
    props: COMPANY_HISTORY_DEFAULT_PROPS,
  },
  {
    type: "heading",
    label: "Legacy heading",
    description: "Blok judul dari versi editor sebelumnya.",
    icon: Type,
    width: 24,
    height: 4,
    minWidth: 1,
    props: { text: "", level: 2, align: "left" },
  },
  {
    type: "split",
    label: "Legacy text + image",
    description: "Blok dari versi editor sebelumnya.",
    icon: Columns2,
    width: 24,
    height: 12,
    minWidth: 1,
    props: { mediaId: "", html: "", imageSide: "left", media: null },
  },
  {
    type: "cta",
    label: "Legacy CTA",
    description: "Blok dari versi editor sebelumnya.",
    icon: Link2,
    width: 12,
    height: 6,
    minWidth: 1,
    props: { label: "", href: "", description: "" },
  },
  {
    type: "gallery",
    label: "Legacy gallery",
    description: "Blok dari versi editor sebelumnya.",
    icon: ImageIcon,
    width: 24,
    height: 10,
    minWidth: 1,
    props: {
      mediaIds: [],
      mediaItems: [],
      borderRadiusMode: "all",
      borderRadius: 0,
      borderRadiusTopLeft: 0,
      borderRadiusTopRight: 0,
      borderRadiusBottomRight: 0,
      borderRadiusBottomLeft: 0,
    },
  },
  {
    type: "spacer",
    label: "Legacy spacer",
    description: "Blok dari versi editor sebelumnya.",
    icon: Minus,
    width: 24,
    height: 3,
    minWidth: 1,
    props: {},
  },
];

export const TOOL_BY_TYPE = Object.fromEntries(
  TOOL_DEFINITIONS.map((tool) => [tool.type, tool]),
) as Record<PageBlockType, ToolDefinition>;

export const ACTIVE_TOOLS: ToolDefinition<ActivePageBlockType>[] =
  ACTIVE_BLOCK_TYPES.map((type) => ({ ...TOOL_BY_TYPE[type], type }));

export function stringProp(props: PageBlockProps, key: string, fallback = "") {
  const value = props[key];
  return typeof value === "string" ? value : fallback;
}

export function headingLevelProp(props: PageBlockProps) {
  const level = Number(props.level);
  return Number.isFinite(level)
    ? Math.max(1, Math.min(4, Math.round(level)))
    : 2;
}

export function mediaProp(props: PageBlockProps) {
  const value = props.media;
  return value && typeof value === "object" ? (value as Media) : null;
}

export function mediaItemsProp(props: PageBlockProps) {
  return Array.isArray(props.mediaItems) ? (props.mediaItems as Media[]) : [];
}

export const BORDER_RADIUS_CORNERS = [
  { key: "borderRadiusTopLeft", label: "Top left", position: "top-left" },
  { key: "borderRadiusTopRight", label: "Top right", position: "top-right" },
  {
    key: "borderRadiusBottomLeft",
    label: "Bottom left",
    position: "bottom-left",
  },
  {
    key: "borderRadiusBottomRight",
    label: "Bottom right",
    position: "bottom-right",
  },
] as const;

type BorderRadiusCornerPosition =
  (typeof BORDER_RADIUS_CORNERS)[number]["position"];

function BorderRadiusCornerIcon({
  position,
}: {
  position: BorderRadiusCornerPosition;
}) {
  const rotation = {
    "top-left": 0,
    "top-right": 90,
    "bottom-right": 180,
    "bottom-left": 270,
  }[position];

  return (
    <svg
      className="page-builder-radius-corner-icon"
      viewBox="0 0 16 16"
      aria-hidden="true"
      focusable="false"
      style={{ transform: `rotate(${rotation}deg)` }}
    >
      <path d="M3.5 12.5V7A3.5 3.5 0 0 1 7 3.5h5.5" />
    </svg>
  );
}

export function radiusProp(props: PageBlockProps, key: string, fallback = 0) {
  const value = Number(props[key]);
  return Number.isFinite(value)
    ? Math.max(0, Math.min(96, Math.round(value)))
    : fallback;
}

export function boundedNumberProp(
  props: PageBlockProps,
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

export const TEXT_BLEND_MODES = [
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

export function textDesignStyle(props: PageBlockProps): CSSProperties {
  const strokeStyle = stringProp(props, "strokeStyle", "none");
  const stroke =
    strokeStyle === "none"
      ? "none"
      : `${boundedNumberProp(props, "strokeWidth", 1, 0, 20)}px ${strokeStyle} ${stringProp(props, "strokeColor", "#263238")}`;
  const blendMode = stringProp(props, "blendMode", "normal");
  const safeBlendMode = TEXT_BLEND_MODES.includes(
    blendMode as (typeof TEXT_BLEND_MODES)[number],
  )
    ? blendMode
    : "normal";

  return {
    backgroundColor:
      props.backgroundEnabled === true
        ? stringProp(props, "backgroundColor", "#ffffff")
        : "transparent",
    outline: stroke,
    outlineOffset: "0px",
    mixBlendMode: safeBlendMode as CSSProperties["mixBlendMode"],
    filter:
      props.blurEnabled === true
        ? `blur(${boundedNumberProp(props, "blurRadius", 4, 0, 40)}px)`
        : "none",
    opacity: boundedNumberProp(props, "opacity", 100, 0, 100) / 100,
    transform: `translate(${boundedNumberProp(props, "offsetX", 0, -500, 500)}px, ${boundedNumberProp(props, "offsetY", 0, -500, 500)}px) rotate(${boundedNumberProp(props, "rotation", 0, -180, 180)}deg) skew(${boundedNumberProp(props, "skewX", 0, -80, 80)}deg, ${boundedNumberProp(props, "skewY", 0, -80, 80)}deg) scale(${boundedNumberProp(props, "scaleX", 100, 25, 200) / 100}, ${boundedNumberProp(props, "scaleY", 100, 25, 200) / 100})`,
    transformOrigin: "center",
  };
}

export function imageEffectFilter(effect: string) {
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

export const IMAGE_SHAPE_OPTIONS = [
  ["circle", "Circle"],
  ["diamond", "Diamond"],
  ["quarter", "Quarter circle"],
  ["plus", "Plus"],
  ["flower", "Flower"],
  ["burst", "Burst"],
  ["triangle", "Triangle"],
  ["steps", "Steps"],
  ["octagon", "Octagon"],
  ["cross", "Cross"],
  ["squircle", "Squircle"],
  ["bowtie", "Bow tie"],
] as const;

export const IMAGE_ASPECT_RATIOS = ["1:1", "2:3", "3:2"] as const;

export function imageShapeClipPath(shape: string) {
  switch (shape) {
    case "circle":
      return "circle(50% at 50% 50%)";
    case "diamond":
      return "polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)";
    case "quarter":
      return "circle(100% at 100% 0%)";
    case "plus":
      return "polygon(35% 0%, 65% 0%, 65% 35%, 100% 35%, 100% 65%, 65% 65%, 65% 100%, 35% 100%, 35% 65%, 0% 65%, 0% 35%, 35% 35%)";
    case "flower":
      return "polygon(50% 0%, 62% 12%, 78% 5%, 82% 22%, 98% 28%, 88% 43%, 100% 56%, 83% 64%, 88% 82%, 69% 82%, 61% 100%, 48% 87%, 34% 100%, 27% 82%, 9% 84%, 14% 66%, 0% 55%, 13% 42%, 5% 25%, 23% 21%, 30% 4%, 44% 13%)";
    case "burst":
      return "polygon(50% 0%, 61% 22%, 82% 7%, 78% 31%, 100% 30%, 84% 48%, 100% 66%, 76% 67%, 82% 94%, 59% 78%, 50% 100%, 40% 78%, 18% 94%, 24% 68%, 0% 66%, 16% 49%, 0% 30%, 24% 31%, 18% 7%, 40% 22%)";
    case "triangle":
      return "polygon(0% 0%, 0% 100%, 100% 100%)";
    case "steps":
      return "polygon(0% 0%, 34% 0%, 34% 34%, 67% 34%, 67% 67%, 100% 67%, 100% 100%, 0% 100%)";
    case "octagon":
      return "polygon(30% 0%, 70% 0%, 100% 30%, 100% 70%, 70% 100%, 30% 100%, 0% 70%, 0% 30%)";
    case "cross":
      return "polygon(38% 0%, 62% 0%, 62% 38%, 100% 38%, 100% 62%, 62% 62%, 62% 100%, 38% 100%, 38% 62%, 0% 62%, 0% 38%, 38% 38%)";
    case "squircle":
      return "inset(0 round 28%)";
    case "bowtie":
      return "polygon(0% 0%, 100% 25%, 100% 75%, 0% 100%, 18% 50%)";
    default:
      return "none";
  }
}

export function imageAspectRatioStyle(ratio: string) {
  const normalizedRatio = IMAGE_ASPECT_RATIOS.includes(
    ratio as (typeof IMAGE_ASPECT_RATIOS)[number],
  )
    ? ratio
    : "1:1";
  const dimensions =
    normalizedRatio === "2:3"
      ? { width: "min(100cqw, 66.6667cqh)", height: "min(100cqh, 150cqw)" }
      : normalizedRatio === "3:2"
        ? { width: "min(100cqw, 150cqh)", height: "min(100cqh, 66.6667cqw)" }
        : { width: "min(100cqw, 100cqh)", height: "min(100cqh, 100cqw)" };
  return {
    ...dimensions,
    aspectRatio: normalizedRatio.replace(":", " / "),
  };
}

export function blockBorderRadius(props: PageBlockProps) {
  const all = radiusProp(props, "borderRadius");
  if (stringProp(props, "borderRadiusMode", "all") !== "custom") {
    return `${all}px`;
  }

  return [
    radiusProp(props, "borderRadiusTopLeft", all),
    radiusProp(props, "borderRadiusTopRight", all),
    radiusProp(props, "borderRadiusBottomRight", all),
    radiusProp(props, "borderRadiusBottomLeft", all),
  ]
    .map((radius) => `${radius}px`)
    .join(" ");
}

export function hasRoundedCorners(props: PageBlockProps) {
  const keys =
    stringProp(props, "borderRadiusMode", "all") === "custom"
      ? BORDER_RADIUS_CORNERS.map(({ key }) => key)
      : ["borderRadius"];
  return keys.some((key) => radiusProp(props, key) > 0);
}

function CornerRadiusModeIcon({ mode }: { mode: "all" | "custom" }) {
  return mode === "all" ? (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M8 3.5h8A4.5 4.5 0 0 1 20.5 8v8a4.5 4.5 0 0 1-4.5 4.5H8A4.5 4.5 0 0 1 3.5 16V8A4.5 4.5 0 0 1 8 3.5Z" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M9 3.5H7.5A4 4 0 0 0 3.5 7.5V9M15 3.5h1.5a4 4 0 0 1 4 4V9M20.5 15v1.5a4 4 0 0 1-4 4H15M9 20.5H7.5a4 4 0 0 1-4-4V15" />
    </svg>
  );
}

export function BorderRadiusControl({
  props,
  onChange,
}: {
  props: PageBlockProps;
  onChange: (partial: PageBlockProps) => void;
}) {
  const custom = stringProp(props, "borderRadiusMode", "all") === "custom";
  const allRadius = radiusProp(props, "borderRadius");

  const updateRadius = (key: string, value: string) => {
    const radius = Math.max(0, Math.min(96, Math.round(Number(value) || 0)));
    onChange({ [key]: radius });
  };

  return (
    <fieldset className="page-builder-radius-control">
      <legend className="page-builder-radius-visually-hidden">Corner radius</legend>
      <div
        className="page-builder-radius-modes"
        role="group"
        aria-label="Corner radius mode"
      >
        <button
          type="button"
          className="page-builder-radius-mode-button"
          aria-label="Uniform radius"
          title="Uniform radius"
          aria-pressed={!custom}
          onClick={() => onChange({ borderRadiusMode: "all" })}
        >
          <CornerRadiusModeIcon mode="all" />
          <span>Uniform</span>
        </button>
        <button
          type="button"
          className="page-builder-radius-mode-button"
          aria-label="Set each corner"
          title="Set each corner"
          aria-pressed={custom}
          onClick={() =>
            onChange({
              borderRadiusMode: "custom",
              ...Object.fromEntries(
                BORDER_RADIUS_CORNERS.map(({ key }) => [
                  key,
                  custom ? radiusProp(props, key, allRadius) : allRadius,
                ]),
              ),
            })
          }
        >
          <CornerRadiusModeIcon mode="custom" />
          <span>Per corner</span>
        </button>
      </div>
      {!custom ? (
        <label className="page-builder-radius-label page-builder-radius-uniform">
          <span>All corners</span>
          <span className="page-builder-radius-input-wrap">
            <input
              type="number"
              min={0}
              max={96}
              step={1}
              value={allRadius}
              aria-label="Corner radius in pixels"
              onChange={(event) =>
                updateRadius("borderRadius", event.target.value)
              }
            />
            <span>px</span>
          </span>
        </label>
      ) : (
        <div className="page-builder-radius-corners">
          {BORDER_RADIUS_CORNERS.map(({ key, label, position }) => (
            <label
              className="page-builder-radius-label page-builder-radius-corner-field"
              key={key}
              title={label}
            >
              <BorderRadiusCornerIcon position={position} />
              <span className="page-builder-radius-input-wrap">
                <input
                  type="number"
                  min={0}
                  max={96}
                  step={1}
                  value={radiusProp(props, key, allRadius)}
                  aria-label={`${label} corner radius`}
                  onChange={(event) => updateRadius(key, event.target.value)}
                />
                <span>px</span>
              </span>
            </label>
          ))}
        </div>
      )}
      <small>Batas radius 0–96 px.</small>
    </fieldset>
  );
}

