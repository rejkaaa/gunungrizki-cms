/**
 * Nama blok di panel Layers diambil dari isinya, sehingga ikut berubah saat
 * teks diedit. Hasilnya dipotong agar panel tidak meluap.
 */

const MAX_LENGTH = 60;

type LayerProps = Record<string, unknown> | undefined;

function str(value: unknown) {
  return typeof value === "string" ? value : "";
}

function collapse(value: string) {
  return value.replace(/\s+/g, " ").trim();
}

function htmlToText(html: string) {
  if (!html) return "";
  const source = html.slice(0, 2000).replace(/<\/(p|div|li|h[1-6])>|<br\s*\/?>/gi, " ");
  if (typeof DOMParser === "undefined") return collapse(source.replace(/<[^>]*>/g, ""));
  return collapse(new DOMParser().parseFromString(source, "text/html").body.textContent ?? "");
}

function clip(text: string) {
  const clean = collapse(text);
  return clean.length > MAX_LENGTH ? `${clean.slice(0, MAX_LENGTH - 1).trimEnd()}…` : clean;
}

function fieldLabels(props: NonNullable<LayerProps>) {
  const fields = Array.isArray(props.fields) ? props.fields : [];
  return fields
    .map((field) => (field && typeof field === "object" ? str((field as Record<string, unknown>).label) : ""))
    .filter(Boolean)
    .join(", ");
}

function rawName(component: string, props: LayerProps) {
  if (!props) return "";
  switch (component) {
    case "text":
    case "split":
      return htmlToText(str(props.html));
    case "heading":
      return str(props.text);
    case "button":
    case "cta":
      return str(props.label);
    case "image":
      return str(props.alt) || str(props.caption);
    case "video":
      return str(props.url).replace(/^https?:\/\/(www\.)?/i, "");
    case "pdf-viewer":
      return str(props.title) || str(props.filename);
    case "form":
      return fieldLabels(props) || str(props.submitLabel);
    case "office-locations":
    case "accordion":
    case "feature-card":
    case "callout":
    case "article-feed":
    case "company-history":
      return str(props.title);
    case "vision-mission":
      return str(props.vision);
    default:
      return "";
  }
}

/** Nama dari isi blok, atau string kosong bila blok belum berisi kata. */
export function blockLayerName(component: string, props: LayerProps) {
  return clip(rawName(component, props));
}
