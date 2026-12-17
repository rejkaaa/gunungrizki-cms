import { useState } from 'react';
import type { Editor } from '@tiptap/react';
import {
  Bold, Italic, Underline, Strikethrough, Code,
  Heading2, Heading3, Heading4,
  List, ListOrdered, Quote, Minus,
  AlignLeft, AlignCenter, AlignRight, AlignJustify,
  Link as LinkIcon, Unlink, ImagePlus, FileText, Table as TableIcon,
  Palette, Highlighter, Undo, Redo, Eraser,
} from 'lucide-react';
import { WARNA_TEKS, WARNA_SOROT } from './extensions';

type Props = {
  editor: Editor;
  onSisipGambar: () => void;
  onSisipPdf?: () => void;
  enablePdf?: boolean;
  enableImageAlignment?: boolean;
};

function Tombol({
  aktif, onClick, title, children, nonaktif,
}: {
  aktif?: boolean;
  onClick: () => void;
  title: string;
  children: React.ReactNode;
  nonaktif?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      disabled={nonaktif}
      className={`rounded-[8px] p-2 transition ${
        aktif
          ? 'bg-[var(--ad-accent-soft)] text-[var(--ad-accent)]'
          : 'text-[var(--ad-muted)] hover:bg-[var(--ad-hover)] hover:text-[var(--ad-ink)]'
      } disabled:opacity-30`}
    >
      {children}
    </button>
  );
}

function Pemisah() {
  return <div className="mx-1 my-1 w-px bg-[var(--ad-line)]" />;
}

export function EditorToolbar({
  editor,
  onSisipGambar,
  onSisipPdf,
  enablePdf = false,
  enableImageAlignment = false,
}: Props) {
  const [bukaWarna, setBukaWarna] = useState<'teks' | 'sorot' | null>(null);
  const selectedImage = enableImageAlignment && editor.isActive('image');
  const currentImageAlignment = selectedImage
    ? editor.getAttributes('image').textAlign ?? 'left'
    : null;

  function alignmentIsActive(alignment: 'left' | 'center' | 'right' | 'justify') {
    return selectedImage
      ? currentImageAlignment === alignment
      : editor.isActive({ textAlign: alignment });
  }

  function aturTautan() {
    const sekarang = editor.getAttributes('link').href ?? '';
    const url = prompt('Link URL:', sekarang);

    if (url === null) return;

    if (url === '') {
      editor.chain().focus().unsetLink().run();
      return;
    }

    editor.chain().focus().setLink({ href: url }).run();
  }

  return (
    <div className="sticky top-0 z-10 flex flex-wrap items-center gap-0.5 border-b border-[var(--ad-line)] bg-[var(--ad-surface)] p-2">
      <Tombol
        aktif={editor.isActive('bold')}
        onClick={() => editor.chain().focus().toggleMark('bold').run()}
        title="Bold"
      >
        <Bold size={16} />
      </Tombol>
      <Tombol
        aktif={editor.isActive('italic')}
        onClick={() => editor.chain().focus().toggleMark('italic').run()}
        title="Italic"
      >
        <Italic size={16} />
      </Tombol>
      <Tombol
        aktif={editor.isActive('underline')}
        onClick={() => editor.chain().focus().toggleMark('underline').run()}
        title="Underline"
      >
        <Underline size={16} />
      </Tombol>
      <Tombol
        aktif={editor.isActive('strike')}
        onClick={() => editor.chain().focus().toggleMark('strike').run()}
        title="Strikethrough"
      >
        <Strikethrough size={16} />
      </Tombol>

      <Pemisah />

      <Tombol
        aktif={editor.isActive('heading', { level: 2 })}
        onClick={() =>
          editor
            .chain()
            .focus()
            .toggleNode('heading', 'paragraph', { level: 2 })
            .run()
        }
        title="Heading 2"
      >
        <Heading2 size={16} />
      </Tombol>
      <Tombol
        aktif={editor.isActive('heading', { level: 3 })}
        onClick={() =>
          editor
            .chain()
            .focus()
            .toggleNode('heading', 'paragraph', { level: 3 })
            .run()
        }
        title="Heading 3"
      >
        <Heading3 size={16} />
      </Tombol>
      <Tombol
        aktif={editor.isActive('heading', { level: 4 })}
        onClick={() =>
          editor
            .chain()
            .focus()
            .toggleNode('heading', 'paragraph', { level: 4 })
            .run()
        }
        title="Heading 4"
      >
        <Heading4 size={16} />
      </Tombol>

      <Pemisah />

      <Tombol
        aktif={editor.isActive('bulletList')}
        onClick={() => editor.chain().focus().toggleList('bulletList', 'listItem').run()}
        title="Bulleted list"
      >
        <List size={16} />
      </Tombol>
      <Tombol
        aktif={editor.isActive('orderedList')}
        onClick={() => editor.chain().focus().toggleList('orderedList', 'listItem').run()}
        title="Numbered list"
      >
        <ListOrdered size={16} />
      </Tombol>
      <Tombol
        aktif={editor.isActive('blockquote')}
        onClick={() => editor.chain().focus().toggleWrap('blockquote').run()}
        title="Blockquote"
      >
        <Quote size={16} />
      </Tombol>
      <Tombol
        aktif={editor.isActive('codeBlock')}
        onClick={() => editor.chain().focus().toggleNode('codeBlock', 'paragraph').run()}
        title="Code block"
      >
        <Code size={16} />
      </Tombol>
      <Tombol
        onClick={() =>
          editor.chain().focus().insertContent({ type: 'horizontalRule' }).run()
        }
        title="Horizontal rule"
      >
        <Minus size={16} />
      </Tombol>

      <Pemisah />

      <Tombol
        aktif={alignmentIsActive('left')}
        onClick={() => editor.chain().focus().setTextAlign('left').run()}
        title="Align left"
      >
        <AlignLeft size={16} />
      </Tombol>
      <Tombol
        aktif={alignmentIsActive('center')}
        onClick={() => editor.chain().focus().setTextAlign('center').run()}
        title="Align center"
      >
        <AlignCenter size={16} />
      </Tombol>
      <Tombol
        aktif={alignmentIsActive('right')}
        onClick={() => editor.chain().focus().setTextAlign('right').run()}
        title="Align right"
      >
        <AlignRight size={16} />
      </Tombol>
      <Tombol
        aktif={alignmentIsActive('justify')}
        onClick={() => editor.chain().focus().setTextAlign('justify').run()}
        title="Justify"
        nonaktif={selectedImage}
      >
        <AlignJustify size={16} />
      </Tombol>

      <Pemisah />

      <div className="relative">
        <Tombol
          onClick={() => setBukaWarna(bukaWarna === 'teks' ? null : 'teks')}
          title="Text color"
        >
          <Palette size={16} />
        </Tombol>

        {bukaWarna === 'teks' && (
          <div className="absolute left-0 top-full z-20 mt-1 flex gap-1 rounded-[12px] border border-[var(--ad-line)] bg-white p-2.5 shadow-[0_12px_32px_rgb(21_26_46/16%)]">
            {WARNA_TEKS.map((w) => (
              <button
                key={w.nilai}
                type="button"
                title={w.nama}
                onClick={() => {
                  editor.chain().focus().setColor(w.nilai).run();
                  setBukaWarna(null);
                }}
                className="h-6 w-6 rounded-[7px] border border-[var(--ad-line)]"
                style={{ backgroundColor: w.nilai }}
              />
            ))}
            <button
              type="button"
              title="Remove color"
              onClick={() => {
                editor.chain().focus().unsetColor().run();
                setBukaWarna(null);
              }}
              className="rounded-[7px] p-1 text-[var(--ad-muted)] hover:bg-[var(--ad-hover)]"
            >
              <Eraser size={14} />
            </button>
          </div>
        )}
      </div>

      <div className="relative">
        <Tombol
          aktif={editor.isActive('highlight')}
          onClick={() => setBukaWarna(bukaWarna === 'sorot' ? null : 'sorot')}
          title="Highlight"
        >
          <Highlighter size={16} />
        </Tombol>

        {bukaWarna === 'sorot' && (
          <div className="absolute left-0 top-full z-20 mt-1 flex gap-1 rounded-[12px] border border-[var(--ad-line)] bg-white p-2.5 shadow-[0_12px_32px_rgb(21_26_46/16%)]">
            {WARNA_SOROT.map((w) => (
              <button
                key={w.nilai}
                type="button"
                title={w.nama}
                onClick={() => {
                  editor.chain().focus().toggleHighlight({ color: w.nilai }).run();
                  setBukaWarna(null);
                }}
                className="h-6 w-6 rounded-[7px] border border-[var(--ad-line)]"
                style={{ backgroundColor: w.nilai }}
              />
            ))}
            <button
              type="button"
              title="Remove highlight"
              onClick={() => {
                editor.chain().focus().unsetHighlight().run();
                setBukaWarna(null);
              }}
              className="rounded-[7px] p-1 text-[var(--ad-muted)] hover:bg-[var(--ad-hover)]"
            >
              <Eraser size={14} />
            </button>
          </div>
        )}
      </div>

      <Pemisah />

      <Tombol
        aktif={editor.isActive('link')}
        onClick={aturTautan}
        title="Link"
      >
        <LinkIcon size={16} />
      </Tombol>
      <Tombol
        onClick={() => editor.chain().focus().unsetLink().run()}
        title="Remove link"
        nonaktif={!editor.isActive('link')}
      >
        <Unlink size={16} />
      </Tombol>
      <Tombol onClick={onSisipGambar} title="Insert image">
        <ImagePlus size={16} />
      </Tombol>
      {enablePdf && onSisipPdf && (
        <Tombol onClick={onSisipPdf} title="Insert PDF document">
          <FileText size={16} />
        </Tombol>
      )}
      <Tombol
        onClick={() =>
          editor
            .chain()
            .focus()
            .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
            .run()
        }
        title="Insert table"
      >
        <TableIcon size={16} />
      </Tombol>

      <Pemisah />

      <Tombol
        onClick={() => editor.chain().focus().unsetAllMarks().clearNodes().run()}
        title="Clear formatting"
      >
        <Eraser size={16} />
      </Tombol>
      <Tombol
        onClick={() => editor.chain().focus().undo().run()}
        title="Undo"
        nonaktif={!editor.can().undo()}
      >
        <Undo size={16} />
      </Tombol>
      <Tombol
        onClick={() => editor.chain().focus().redo().run()}
        title="Redo"
        nonaktif={!editor.can().redo()}
      >
        <Redo size={16} />
      </Tombol>
    </div>
  );
}
