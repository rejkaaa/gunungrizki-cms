import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { AlignCenter, AlignJustify, AlignLeft, AlignRight, Bold, Highlighter, Italic, Link as LinkIcon, List, ListOrdered, Palette, RemoveFormatting, Strikethrough, Subscript as SubscriptIcon, Superscript as SuperscriptIcon, Underline, X } from "lucide-react";
import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import type { Editor } from "@tiptap/react";
import { editorExtensions, PALET_TEKS, WARNA_SOROT } from "@/components/editor/extensions";
import { PAGE_GRID } from "@/features/pages/page-layout";
import { NumberField } from "./typography-controls";
import { FONT_FAMILIES, FONT_SIZE_PRESETS, fontFamilyCss, fontFamilyIdFromCss } from "./typography-options";

export function EditableHtml({
  value,
  placeholder,
  className,
  onCommit,
}: {
  value: string;
  placeholder: string;
  className: string;
  onCommit: (value: string) => void;
}) {
  const elementRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = elementRef.current;
    if (!element || document.activeElement === element) return;
    if (element.innerHTML !== value) element.innerHTML = value;
  }, [value]);

  return (
    <div
      ref={elementRef}
      contentEditable
      suppressContentEditableWarning
      data-placeholder={placeholder}
      onBlur={(event) => onCommit(event.currentTarget.innerHTML)}
      className={className}
      dangerouslySetInnerHTML={{ __html: value }}
    />
  );
}

function TextFormatButton({
  editor,
  title,
  active = false,
  onClick,
  children,
}: {
  editor: Editor;
  title: string;
  active?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      aria-pressed={active}
      disabled={!editor.isEditable}
      className={`page-builder-text-format-button ${active ? "is-active" : ""}`}
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

function normalizeLinkUrl(raw: string): string {
  const value = raw.trim();
  if (!value) return "";
  if (/^(https?:|mailto:|tel:|\/|#)/i.test(value)) return value;
  return `https://${value}`;
}

const HEX_COLOR = /^#[0-9a-f]{6}$/i;

function ColorMenu({
  label,
  palette,
  current,
  fallback,
  onPick,
  onClear,
  children,
}: {
  label: string;
  palette: { nama: string; nilai: string }[];
  current: string | null;
  fallback: string;
  onPick: (color: string) => void;
  onClear: () => void;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [hex, setHex] = useState("");
  const shown = current && HEX_COLOR.test(current) ? current : fallback;

  const commitHex = () => {
    const value = hex.trim().startsWith("#") ? hex.trim() : `#${hex.trim()}`;
    if (HEX_COLOR.test(value)) {
      onPick(value.toLowerCase());
      setHex("");
    }
  };

  return (
    <div className="page-builder-text-color-picker">
      <button
        type="button"
        title={label}
        aria-label={label}
        aria-expanded={open}
        className="page-builder-text-format-button has-swatch"
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => setOpen((value) => !value)}
      >
        {children}
        <i style={{ backgroundColor: current ?? "transparent" }} />
      </button>
      {open && (
        <div className="page-builder-text-color-menu" aria-label={label}>
          <div className="page-builder-text-color-grid">
            {palette.map((color) => (
              <button
                type="button"
                key={color.nilai}
                title={color.nama}
                aria-label={`${label}: ${color.nama}`}
                style={{ backgroundColor: color.nilai }}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => {
                  onPick(color.nilai);
                  setOpen(false);
                }}
              />
            ))}
            <button
              type="button"
              className="page-builder-text-color-reset"
              title="Tanpa warna"
              aria-label={`${label}: tanpa warna`}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => {
                onClear();
                setOpen(false);
              }}
            >
              <X size={14} />
            </button>
          </div>
          <div className="page-builder-text-color-custom">
            <input
              type="color"
              aria-label={`${label}: pilih warna bebas`}
              value={shown}
              onChange={(event) => onPick(event.target.value)}
            />
            <input
              type="text"
              aria-label={`${label}: kode hex`}
              placeholder={shown}
              maxLength={7}
              value={hex}
              onChange={(event) => setHex(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  commitHex();
                }
              }}
              onBlur={commitHex}
            />
          </div>
        </div>
      )}
    </div>
  );
}

function PageTextToolbar({ editor }: { editor: Editor }) {
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");
  const state = useEditorState({
    editor,
    selector: ({ editor: current }) => ({
      block: current.isActive("heading", { level: 1 })
        ? "h1"
        : current.isActive("heading", { level: 2 })
          ? "h2"
          : current.isActive("heading", { level: 3 })
            ? "h3"
            : current.isActive("heading", { level: 4 })
              ? "h4"
              : current.isActive("blockquote")
                ? "quote"
                : "p",
      bold: current.isActive("bold"),
      italic: current.isActive("italic"),
      underline: current.isActive("underline"),
      strike: current.isActive("strike"),
      subscript: current.isActive("subscript"),
      superscript: current.isActive("superscript"),
      bulletList: current.isActive("bulletList"),
      orderedList: current.isActive("orderedList"),
      alignLeft: current.isActive({ textAlign: "left" }),
      alignCenter: current.isActive({ textAlign: "center" }),
      alignRight: current.isActive({ textAlign: "right" }),
      alignJustify: current.isActive({ textAlign: "justify" }),
      link: current.isActive("link"),
      linkHref: (current.getAttributes("link").href as string | undefined) ?? "",
      hasSelection: !current.state.selection.empty,
      fontSizeAttr: (current.getAttributes("textStyle").fontSize as string | undefined) ?? null,
      fontFamilyAttr: (current.getAttributes("textStyle").fontFamily as string | undefined) ?? null,
      letterSpacingAttr: (current.getAttributes("textStyle").letterSpacing as string | undefined) ?? null,
      computedSize: (() => {
        try {
          const node = current.view.domAtPos(current.state.selection.from).node;
          const element = node instanceof HTMLElement ? node : node.parentElement;
          return element ? Math.round(parseFloat(getComputedStyle(element).fontSize)) : 16;
        } catch {
          return 16;
        }
      })(),
      color: (current.getAttributes("textStyle").color as string | undefined) ?? null,
      highlight: (current.getAttributes("highlight").color as string | undefined) ?? null,
    }),
  });

  const setBlock = (value: string) => {
    const chain = editor.chain().focus();
    if (value === "quote") {
      if (!editor.isActive("blockquote")) chain.setNode("paragraph").setBlockquote().run();
      return;
    }
    if (editor.isActive("blockquote")) chain.unsetBlockquote();
    if (value === "p") chain.setNode("paragraph").run();
    else
      chain
        .setNode("heading", { level: Number(value.slice(1)) as 1 | 2 | 3 | 4 })
        .run();
  };

  const sizeValue = state.fontSizeAttr ? Math.round(parseFloat(state.fontSizeAttr)) : null;
  const spacingValue = state.letterSpacingAttr
    ? Math.round(parseFloat(state.letterSpacingAttr) * 100)
    : null;
  const setSpacing = (value: number | null) => {
    const chain = editor
      .chain()
      .focus()
      .setMark("textStyle", { letterSpacing: value === null ? null : `${value / 100}em` });
    if (value === null) chain.removeEmptyTextStyle();
    chain.run();
  };

  const openLink = () => {
    setLinkUrl(state.linkHref);
    setLinkOpen(true);
  };

  const applyLink = () => {
    const href = normalizeLinkUrl(linkUrl);
    const chain = editor.chain().focus().extendMarkRange("link");
    if (!href) chain.unsetLink().run();
    else
      chain
        .setLink({ href, target: /^https?:/i.test(href) ? "_blank" : null })
        .run();
    setLinkOpen(false);
  };

  return (
    <div
      className="page-builder-text-toolbar"
      role="toolbar"
      aria-label="Write text formatting"
    >
      <select
        className="page-builder-text-style-select"
        aria-label="Gaya paragraf"
        value={state.block}
        onChange={(event) => setBlock(event.target.value)}
      >
        <option value="p">Paragraf</option>
        <option value="h1">Judul 1</option>
        <option value="h2">Judul 2</option>
        <option value="h3">Judul 3</option>
        <option value="h4">Judul 4</option>
        <option value="quote">Kutipan</option>
      </select>
      <select
        className="page-builder-text-style-select"
        aria-label="Font"
        value={fontFamilyIdFromCss(state.fontFamilyAttr)}
        onChange={(event) => {
          const css = fontFamilyCss(event.target.value);
          if (css) editor.chain().focus().setFontFamily(css).run();
          else editor.chain().focus().unsetFontFamily().run();
        }}
      >
        <option value="">Font situs</option>
        {FONT_FAMILIES.map((font) => (
          <option key={font.id} value={font.id}>
            {font.label}
          </option>
        ))}
      </select>
      <NumberField
        label="Aa"
        value={sizeValue}
        placeholder={String(state.computedSize)}
        min={8}
        max={200}
        unit="px"
        presets={FONT_SIZE_PRESETS}
        resetLabel="Ikuti blok"
        keepEditorFocus
        onChange={(value) => editor.chain().focus().setFontSize(`${value}px`).run()}
        onReset={() => editor.chain().focus().unsetFontSize().run()}
      />
      <NumberField
        label="AV"
        value={spacingValue}
        placeholder="0"
        min={-10}
        max={50}
        unit="%"
        resetLabel="Bawaan"
        keepEditorFocus
        onChange={(value) => setSpacing(value)}
        onReset={() => setSpacing(null)}
      />
      <span className="page-builder-text-format-divider" />
      <TextFormatButton
        editor={editor}
        title="Bold"
        active={state.bold}
        onClick={() => editor.chain().focus().toggleMark("bold").run()}
      >
        <Bold size={16} />
      </TextFormatButton>
      <TextFormatButton
        editor={editor}
        title="Italic"
        active={state.italic}
        onClick={() => editor.chain().focus().toggleMark("italic").run()}
      >
        <Italic size={16} />
      </TextFormatButton>
      <TextFormatButton
        editor={editor}
        title="Underline"
        active={state.underline}
        onClick={() => editor.chain().focus().toggleMark("underline").run()}
      >
        <Underline size={16} />
      </TextFormatButton>
      <TextFormatButton
        editor={editor}
        title="Strikethrough"
        active={state.strike}
        onClick={() => editor.chain().focus().toggleMark("strike").run()}
      >
        <Strikethrough size={16} />
      </TextFormatButton>
      <TextFormatButton
        editor={editor}
        title="Subscript"
        active={state.subscript}
        onClick={() => editor.chain().focus().toggleMark("subscript").run()}
      >
        <SubscriptIcon size={16} />
      </TextFormatButton>
      <TextFormatButton
        editor={editor}
        title="Superscript"
        active={state.superscript}
        onClick={() => editor.chain().focus().toggleMark("superscript").run()}
      >
        <SuperscriptIcon size={16} />
      </TextFormatButton>
      <span className="page-builder-text-format-divider" />
      <ColorMenu
        label="Warna teks"
        palette={PALET_TEKS}
        current={state.color}
        fallback="#1e293b"
        onPick={(color) => editor.chain().focus().setColor(color).run()}
        onClear={() => editor.chain().focus().unsetColor().run()}
      >
        <Palette size={16} />
      </ColorMenu>
      <ColorMenu
        label="Warna sorot"
        palette={WARNA_SOROT}
        current={state.highlight}
        fallback="#fef08a"
        onPick={(color) =>
          editor.chain().focus().setHighlight({ color }).run()
        }
        onClear={() => editor.chain().focus().unsetHighlight().run()}
      >
        <Highlighter size={16} />
      </ColorMenu>
      <span className="page-builder-text-format-divider" />
      <TextFormatButton
        editor={editor}
        title="Bulleted list"
        active={state.bulletList}
        onClick={() =>
          editor.chain().focus().toggleList("bulletList", "listItem").run()
        }
      >
        <List size={16} />
      </TextFormatButton>
      <TextFormatButton
        editor={editor}
        title="Numbered list"
        active={state.orderedList}
        onClick={() =>
          editor.chain().focus().toggleList("orderedList", "listItem").run()
        }
      >
        <ListOrdered size={16} />
      </TextFormatButton>
      <span className="page-builder-text-format-divider" />
      <TextFormatButton
        editor={editor}
        title="Left Align"
        active={state.alignLeft}
        onClick={() => editor.chain().focus().setTextAlign("left").run()}
      >
        <AlignLeft size={16} />
      </TextFormatButton>
      <TextFormatButton
        editor={editor}
        title="Center Align"
        active={state.alignCenter}
        onClick={() => editor.chain().focus().setTextAlign("center").run()}
      >
        <AlignCenter size={16} />
      </TextFormatButton>
      <TextFormatButton
        editor={editor}
        title="Right Align"
        active={state.alignRight}
        onClick={() => editor.chain().focus().setTextAlign("right").run()}
      >
        <AlignRight size={16} />
      </TextFormatButton>
      <TextFormatButton
        editor={editor}
        title="Justify"
        active={state.alignJustify}
        onClick={() => editor.chain().focus().setTextAlign("justify").run()}
      >
        <AlignJustify size={16} />
      </TextFormatButton>
      <span className="page-builder-text-format-divider" />
      <TextFormatButton
        editor={editor}
        title={
          state.link || state.hasSelection
            ? "Tautan"
            : "Blok teks dulu untuk membuat tautan"
        }
        active={state.link || linkOpen}
        onClick={() => {
          if (state.link || state.hasSelection) openLink();
        }}
      >
        <LinkIcon size={16} />
      </TextFormatButton>
      <TextFormatButton
        editor={editor}
        title="Hapus format"
        onClick={() =>
          editor
            .chain()
            .focus()
            .unsetAllMarks()
            .clearNodes()
            .unsetTextAlign()
            .run()
        }
      >
        <RemoveFormatting size={16} />
      </TextFormatButton>
      {linkOpen && (
        <form
          className="page-builder-text-link-row"
          onSubmit={(event) => {
            event.preventDefault();
            applyLink();
          }}
        >
          <input
            type="text"
            autoFocus
            aria-label="Alamat tautan"
            placeholder="https://contoh.co.id atau /produk"
            value={linkUrl}
            onChange={(event) => setLinkUrl(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                // Cegah Enter ikut masuk ke editor setelah fokus kembali.
                event.preventDefault();
                applyLink();
                return;
              }
              if (event.key === "Escape") {
                event.preventDefault();
                setLinkOpen(false);
                editor.chain().focus().run();
              }
            }}
          />
          <button type="submit">Terapkan</button>
          {state.link && (
            <button
              type="button"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => {
                editor.chain().focus().extendMarkRange("link").unsetLink().run();
                setLinkOpen(false);
              }}
            >
              Lepas
            </button>
          )}
        </form>
      )}
    </div>
  );
}

export function measureTextGrid(content: HTMLElement): { rows: number } | null {
  if (!content.clientWidth) return null;

  const measure = document.createElement("div");
  measure.className = content.className;
  measure.setAttribute("aria-hidden", "true");
  measure.setAttribute("contenteditable", "false");
  Object.assign(measure.style, {
    position: "fixed",
    top: "0",
    left: "-100000px",
    width: `${content.clientWidth}px`,
    height: "auto",
    minHeight: "0",
    maxHeight: "none",
    overflow: "visible",
    visibility: "hidden",
    pointerEvents: "none",
    boxSizing: "border-box",
  });
  measure.innerHTML = content.innerHTML;
  document.body.append(measure);

  const rowsAtWidth = (width: number) => {
    measure.style.width = `${width}px`;
    return Math.max(
      1,
      Math.ceil((measure.scrollHeight + PAGE_GRID.gap) / PAGE_GRID.rowPitch),
    );
  };

  const rows = rowsAtWidth(content.clientWidth);
  measure.remove();
  return { rows };
}

export function InlineTextEditor({
  blockId,
  value,
  align,
  verticalAlign,
  size,
  typography,
  manualHeight,
  editMode,
  focusRequest,
  animation,
  animationDuration,
  onChange,
  onExitEditing,
  onGridMeasure,
}: {
  blockId: string;
  value: string;
  align: string;
  verticalAlign: string;
  size: string;
  typography: {
    fontSize: number | null;
    lineHeight: number | null;
    letterSpacing: number | null;
    fontFamily: string | null;
  };
  manualHeight: boolean;
  editMode: "write" | null;
  focusRequest: number;
  animation: string;
  animationDuration: number;
  onChange: (html: string) => void;
  onExitEditing: () => void;
  onGridMeasure: (rows: number) => void;
}) {
  const [focused, setFocused] = useState(false);
  const onGridMeasureRef = useRef(onGridMeasure);
  const onChangeRef = useRef(onChange);
  const onExitEditingRef = useRef(onExitEditing);
  const measureTextRef = useRef<() => void>(() => {});
  const editor = useEditor(
    {
      extensions: editorExtensions,
      content: value || "<p></p>",
      onFocus: () => setFocused(true),
      editorProps: {
        attributes: {
          class: `page-builder-inline-text-content align-${align} size-${size}`,
          "aria-label": "Isi teks halaman",
        },
      },
    },
    [blockId],
  );

  useEffect(() => {
    onGridMeasureRef.current = onGridMeasure;
  }, [onGridMeasure]);

  useEffect(() => {
    onChangeRef.current = onChange;
    onExitEditingRef.current = onExitEditing;
  }, [onChange, onExitEditing]);

  useEffect(() => {
    if (!editor || focusRequest === 0) return;
    editor.chain().focus().run();
  }, [editor, focusRequest]);

  useEffect(() => {
    if (!editor) return;
    const content = editor.view.dom;
    let frame = 0;
    const measureRows = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const metrics = measureTextGrid(content);
        if (!metrics) return;
        onGridMeasureRef.current(metrics.rows);
      });
    };
    measureTextRef.current = measureRows;

    const resizeObserver = new ResizeObserver(measureRows);
    const handleEditorUpdate = () => measureRows();
    resizeObserver.observe(content);
    editor.on("update", handleEditorUpdate);
    measureRows();

    return () => {
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      editor.off("update", handleEditorUpdate);
      measureTextRef.current = () => {};
    };
  }, [editor]);

  useEffect(() => {
    if (!editor || editor.isFocused) return;
    const nextValue = value || "<p></p>";
    if (editor.getHTML() !== nextValue) {
      editor.commands.setContent(nextValue, { emitUpdate: false });
    }
  }, [editor, value]);

  useEffect(() => {
    if (!editor) return;
    const element = editor.view.dom;
    for (const className of Array.from(element.classList)) {
      if (className.startsWith("align-") || className.startsWith("size-")) {
        element.classList.remove(className);
      }
    }
    element.classList.add(`align-${align}`, `size-${size}`);
    element.style.fontSize = typography.fontSize ? `${typography.fontSize}px` : "";
    element.style.lineHeight = typography.lineHeight ? String(typography.lineHeight / 100) : "";
    element.style.letterSpacing =
      typography.letterSpacing === null ? "" : `${typography.letterSpacing / 100}em`;
    element.style.fontFamily = fontFamilyCss(typography.fontFamily ?? undefined) ?? "";
    measureTextRef.current();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    align,
    editor,
    size,
    typography.fontSize,
    typography.lineHeight,
    typography.letterSpacing,
    typography.fontFamily,
    verticalAlign,
  ]);

  useEffect(() => {
    measureTextRef.current();
  }, [editor, manualHeight]);

  if (!editor) return null;

  return (
    <div
      className={`page-builder-inline-text-editor is-vertical-${verticalAlign}`}
      data-animation={animation}
      onBlur={(event) => {
        // Fokus yang pindah ke toolbar (kolom tautan, hex, dropdown) bukan keluar dari editor.
        const next = event.relatedTarget as Node | null;
        if (next && event.currentTarget.contains(next)) return;
        setFocused(false);
        onChangeRef.current(editor.getHTML());
        onExitEditingRef.current();
      }}
      style={
        {
          "--text-animation-duration": `${animationDuration}ms`,
        } as CSSProperties
      }
    >
      {focused && editMode === "write" && <PageTextToolbar editor={editor} />}
      <EditorContent editor={editor} />
    </div>
  );
}

