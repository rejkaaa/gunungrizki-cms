import { useEffect, useRef, useState } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import { Code2, Eye } from 'lucide-react';
import { toast } from 'sonner';
import { articleEditorExtensions, editorExtensions } from './extensions';
import { EditorToolbar } from './EditorToolbar';
import { MediaDialog } from '@/components/media/FeaturedImagePicker';
import { mediaUrl } from '@/features/media/useMedia';
import { PdfAssetDialog } from './PdfAssetDialog';
import type { PagePdfAsset } from '@/features/pages/usePageAssets';

type Props = {
  value: string;
  onChange: (html: string) => void;
  enableImageAlignment?: boolean;
};

export function RichTextEditor({ value, onChange, enableImageAlignment = false }: Props) {
  const [modeHtml, setModeHtml] = useState(false);
  const [htmlMentah, setHtmlMentah] = useState('');
  const [bukaMedia, setBukaMedia] = useState(false);
  const [bukaPdf, setBukaPdf] = useState(false);
  const posisiSisipPdf = useRef<{ from: number; to: number } | null>(null);

  const editor = useEditor({
    extensions: enableImageAlignment ? articleEditorExtensions : editorExtensions,
    content: value,
    onUpdate: ({ editor }) => onChange(editor.getHTML()),
    editorProps: {
      attributes: {
        class: `prose-editor box-border w-full min-w-0 max-w-full min-h-[360px] px-4 py-3 outline-none${enableImageAlignment ? ' article-content-editor' : ''}`,
      },
    },
  });

  // Isi editor saat data selesai dimuat dari server
  useEffect(() => {
    if (!editor || modeHtml) return;
    if (value && editor.getHTML() !== value) {
      editor.commands.setContent(value, { emitUpdate: false });
    }
  }, [editor, value, modeHtml]);

  function keModeHtml() {
    if (!editor) return;
    setHtmlMentah(rapikanHtml(editor.getHTML()));
    setModeHtml(true);
  }

  function keModeVisual() {
    if (!editor) return;

    try {
      editor.commands.setContent(htmlMentah, { emitUpdate: false });
      onChange(editor.getHTML());
      setModeHtml(false);
    } catch {
      toast.error('HTML tidak valid — periksa kembali tag yang terbuka');
    }
  }

  if (!editor) return null;

  const jumlahKata = editor.storage.characterCount?.words() ?? 0;
  const jumlahKarakter = editor.storage.characterCount?.characters() ?? 0;

  return (
    <div className="overflow-hidden rounded-md border border-slate-300 bg-white focus-within:border-brand-500">
      {modeHtml ? (
        <>
          <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-3 py-2">
            <p className="text-xs text-slate-500">
              Mode HTML — tag yang tidak diizinkan akan dibuang saat disimpan
            </p>
            <button
              type="button"
              onClick={keModeVisual}
              className="flex items-center gap-1.5 rounded px-2 py-1 text-sm text-slate-600 hover:bg-slate-200"
            >
              <Eye size={15} />
              Mode visual
            </button>
          </div>

          <textarea
            value={htmlMentah}
            onChange={(e) => setHtmlMentah(e.target.value)}
            spellCheck={false}
            className="min-h-[360px] w-full resize-y bg-slate-900 px-4 py-3 font-mono text-sm text-slate-100 outline-none"
          />
        </>
      ) : (
        <>
          <EditorToolbar
            editor={editor}
            enableImageAlignment={enableImageAlignment}
            onSisipGambar={() => setBukaMedia(true)}
          enablePdf={enableImageAlignment}
          onSisipPdf={() => {
            posisiSisipPdf.current = {
              from: editor.state.selection.from,
              to: editor.state.selection.to,
            };
            setBukaPdf(true);
          }}
          />
          <EditorContent editor={editor} />
        </>
      )}

      <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-500">
        <span>
          {jumlahKata} kata &middot; {jumlahKarakter} karakter
        </span>

        {!modeHtml && (
          <button
            type="button"
            onClick={keModeHtml}
            className="flex items-center gap-1.5 rounded px-2 py-1 hover:bg-slate-200"
          >
            <Code2 size={14} />
            Mode HTML
          </button>
        )}
      </div>

      {bukaMedia && (
        <MediaDialog
          onClose={() => setBukaMedia(false)}
          onSelect={(media) => {
            editor
              .chain()
              .focus()
              .setImage({
                src: mediaUrl(media, 'medium'),
                alt: media.alt ?? '',
              })
              .run();
            setBukaMedia(false);
          }}
        />
      )}
      {bukaPdf && enableImageAlignment && (
        <PdfAssetDialog
          onClose={() => {
            setBukaPdf(false);
            posisiSisipPdf.current = null;
          }}
          onSelect={(asset: PagePdfAsset, orientation) => {
            const orientationQuery = orientation === 'landscape' ? '?orientation=landscape' : '';
            const href = `/page-assets/pdf/${asset.id}/preview${orientationQuery}`;
            const content = {
              type: 'paragraph',
              content: [
                {
                  type: 'text',
                  text: `PDF · ${asset.filename}`,
                  marks: [
                    {
                      type: 'link',
                      attrs: { href, target: '_blank', rel: 'noopener noreferrer' },
                    },
                  ],
                },
              ],
            };
            const position = posisiSisipPdf.current ?? editor.state.selection;
            editor.chain().focus().insertContentAt(position, content).run();
            posisiSisipPdf.current = null;
            setBukaPdf(false);
          }}
        />
      )}
    </div>
  );
}

/** Beri baris baru antar-blok agar HTML lebih mudah dibaca manusia. */
function rapikanHtml(html: string) {
  return html
    .replace(
      /></g,
      (m, offset, str) => {
        const setelah = str.slice(offset + 1, offset + 12);
        return /^<\/?(p|h[234]|ul|ol|li|blockquote|pre|table|thead|tbody|tr|figure|hr|div)/.test(
          setelah,
        )
          ? '>\n<'
          : m;
      },
    )
    .trim();
}
