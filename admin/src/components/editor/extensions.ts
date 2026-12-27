import type { AnyExtension } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import Link from "@tiptap/extension-link";
import Image from "@tiptap/extension-image";
import TextAlign from "@tiptap/extension-text-align";
import { FontFamily, FontSize, TextStyle } from "@tiptap/extension-text-style";
import { LetterSpacing } from "./letter-spacing";
import Color from "@tiptap/extension-color";
import Highlight from "@tiptap/extension-highlight";
import { Subscript, Superscript } from "./script-marks";
import Placeholder from "@tiptap/extension-placeholder";
import CharacterCount from "@tiptap/extension-character-count";
import { Table } from "@tiptap/extension-table";
import TableRow from "@tiptap/extension-table-row";
import TableCell from "@tiptap/extension-table-cell";
import TableHeader from "@tiptap/extension-table-header";

function createEditorExtensions(enableImageAlignment = false): AnyExtension[] {
  return [
    StarterKit.configure({
      heading: { levels: [1, 2, 3, 4] },
      link: false,
    }),

    Link.configure({
      openOnClick: false,
      autolink: true,
      protocols: ["http", "https", "mailto", "tel"],
    }),

    Image.configure({
      inline: false,
      HTMLAttributes: { class: "editor-image" },
    }),

    TextAlign.configure({
      types: enableImageAlignment
        ? ["heading", "paragraph", "image"]
        : ["heading", "paragraph"],
    }),

    TextStyle,
    FontSize,
    FontFamily,
    LetterSpacing,
    Color,

    Highlight.configure({ multicolor: true }),
    Subscript,
    Superscript,

    Placeholder.configure({
      placeholder: "Mulai menulis di sini...",
    }),

    CharacterCount,

    Table.configure({ resizable: true }),
    TableRow,
    TableHeader,
    TableCell,
  ] as unknown as AnyExtension[];
}

// The page builder and product editor keep paragraph-only alignment. Article images
// opt into image alignment because their HTML is rendered as part of the article body.
export const editorExtensions = createEditorExtensions();
export const articleEditorExtensions = createEditorExtensions(true);

export const WARNA_TEKS = [
  { nama: "Hitam", nilai: "#1e293b" },
  { nama: "Biru", nilai: "#1e6fbf" },
  { nama: "Hijau", nilai: "#15803d" },
  { nama: "Merah", nilai: "#b91c1c" },
  { nama: "Abu", nilai: "#64748b" },
];

export const PALET_TEKS = [
  ...WARNA_TEKS,
  { nama: "Biru merek", nilai: "#2b388f" },
  { nama: "Oranye merek", nilai: "#f48121" },
  { nama: "Hitam pekat", nilai: "#000000" },
  { nama: "Putih", nilai: "#ffffff" },
];

export const WARNA_SOROT = [
  { nama: "Kuning", nilai: "#fef08a" },
  { nama: "Hijau", nilai: "#bbf7d0" },
  { nama: "Biru", nilai: "#bfdbfe" },
  { nama: "Merah muda", nilai: "#fbcfe8" },
];
