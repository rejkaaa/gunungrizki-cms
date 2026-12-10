import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { AlignCenter, AlignLeft, AlignRight, Bold, Heading1, Heading2, Italic, List, ListOrdered, Palette, Pilcrow, Strikethrough, Underline, X } from "lucide-react";
import { EditorContent, useEditor } from "@tiptap/react";
import type { Editor } from "@tiptap/react";
import { editorExtensions, WARNA_TEKS } from "@/components/editor/extensions";
import { PAGE_GRID } from "@/features/pages/page-layout";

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

function PageTextToolbar({ editor }: { editor: Editor }) {
  const [showColors, setShowColors] = useState(false);

  return (
    <div
      className="page-builder-text-toolbar"
      role="toolbar"
      aria-label="Write text formatting"
    >
      <TextFormatButton
        editor={editor}
        title="Heading 1"
        active={editor.isActive("heading", { level: 1 })}
        onClick={() =>
          editor
            .chain()
            .focus()
            .toggleNode("heading", "paragraph", { level: 1 })
            .run()
        }
      >
        <Heading1 size={16} />
      </TextFormatButton>
      <TextFormatButton
        editor={editor}
        title="Heading 2"
        active={editor.isActive("heading", { level: 2 })}
        onClick={() =>
          editor
            .chain()
            .focus()
            .toggleNode("heading", "paragraph", { level: 2 })
            .run()
        }
      >
        <Heading2 size={16} />
      </TextFormatButton>
      <TextFormatButton
        editor={editor}
        title="Paragraph"
        active={editor.isActive("paragraph")}
        onClick={() => editor.chain().focus().setNode("paragraph").run()}
      >
        <Pilcrow size={16} />
      </TextFormatButton>
      <span className="page-builder-text-format-divider" />
      <TextFormatButton
        editor={editor}
        title="Bold"
        active={editor.isActive("bold")}
        onClick={() => editor.chain().focus().toggleMark("bold").run()}
      >
        <Bold size={16} />
      </TextFormatButton>
      <TextFormatButton
        editor={editor}
        title="Italic"
        active={editor.isActive("italic")}
        onClick={() => editor.chain().focus().toggleMark("italic").run()}
      >
        <Italic size={16} />
      </TextFormatButton>
      <TextFormatButton
        editor={editor}
        title="Underline"
        active={editor.isActive("underline")}
        onClick={() => editor.chain().focus().toggleMark("underline").run()}
      >
        <Underline size={16} />
      </TextFormatButton>
      <TextFormatButton
        editor={editor}
        title="Strikethrough"
        active={editor.isActive("strike")}
        onClick={() => editor.chain().focus().toggleMark("strike").run()}
      >
        <Strikethrough size={16} />
      </TextFormatButton>
      <span className="page-builder-text-format-divider" />
      <TextFormatButton
        editor={editor}
        title="Bulleted list"
        active={editor.isActive("bulletList")}
        onClick={() =>
          editor.chain().focus().toggleList("bulletList", "listItem").run()
        }
      >
        <List size={16} />
      </TextFormatButton>
      <TextFormatButton
        editor={editor}
        title="Numbered list"
        active={editor.isActive("orderedList")}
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
        active={editor.isActive({ textAlign: "left" })}
        onClick={() => editor.chain().focus().setTextAlign("left").run()}
      >
        <AlignLeft size={16} />
      </TextFormatButton>
      <TextFormatButton
        editor={editor}
        title="Center Align"
        active={editor.isActive({ textAlign: "center" })}
        onClick={() => editor.chain().focus().setTextAlign("center").run()}
      >
        <AlignCenter size={16} />
      </TextFormatButton>
      <TextFormatButton
        editor={editor}
        title="Right Align"
        active={editor.isActive({ textAlign: "right" })}
        onClick={() => editor.chain().focus().setTextAlign("right").run()}
      >
        <AlignRight size={16} />
      </TextFormatButton>
      <span className="page-builder-text-format-divider" />
      <div className="page-builder-text-color-picker">
        <button
          type="button"
          title="Text Color"
          aria-label="Text Color"
          aria-expanded={showColors}
          className="page-builder-text-format-button"
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => setShowColors((open) => !open)}
        >
          <Palette size={16} />
        </button>
        {showColors && (
          <div
            className="page-builder-text-color-menu"
            aria-label="Choose color"
          >
            {WARNA_TEKS.map((color) => (
              <button
                type="button"
                key={color.nilai}
                title={color.nama}
                aria-label={`Color ${color.nama}`}
                style={{ backgroundColor: color.nilai }}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => {
                  editor.chain().focus().setColor(color.nilai).run();
                  setShowColors(false);
                }}
              />
            ))}
            <button
              type="button"
              className="page-builder-text-color-reset"
              title="No color"
              aria-label="No color"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => {
                editor.chain().focus().unsetColor().run();
                setShowColors(false);
              }}
            >
              <X size={14} />
            </button>
          </div>
        )}
      </div>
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
      onBlur: ({ editor: activeEditor }) => {
        setFocused(false);
        onChangeRef.current(activeEditor.getHTML());
        onExitEditingRef.current();
      },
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
    measureTextRef.current();
  }, [align, editor, size, verticalAlign]);

  useEffect(() => {
    measureTextRef.current();
  }, [editor, manualHeight]);

  if (!editor) return null;

  return (
    <div
      className={`page-builder-inline-text-editor is-vertical-${verticalAlign}`}
      data-animation={animation}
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

