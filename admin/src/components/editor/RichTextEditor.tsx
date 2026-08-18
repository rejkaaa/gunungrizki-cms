import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Link from "@tiptap/extension-link";
import Image from "@tiptap/extension-image";
import { useEffect } from "react";
import {
  Bold,
  Italic,
  List,
  ListOrdered,
  Heading2,
  Heading3,
  Quote,
  Link as LinkIcon,
  Undo,
  Redo,
} from "lucide-react";

type Props = {
  value: string;
  onChange: (html: string) => void;
};

export function RichTextEditor({ value, onChange }: Props) {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({ heading: { levels: [2, 3] } }),
      Link.configure({ openOnClick: false }),
      Image,
    ],
    content: value,
    onUpdate: ({ editor }) => onChange(editor.getHTML()),
    editorProps: {
      attributes: {
        class:
          "prose-editor min-h-[320px] px-4 py-3 outline-none text-slate-800",
      },
    },
  });

  useEffect(() => {
    if (editor && value && editor.getHTML() !== value) {
      editor.commands.setContent(value, { emitUpdate: false });
    }
  }, [editor, value]);

  if (!editor) return null;

  const buttons = [
    {
      icon: Bold,
      action: () => editor.chain().focus().toggleBold().run(),
      active: editor.isActive("bold"),
      label: "Tebal",
    },
    {
      icon: Italic,
      action: () => editor.chain().focus().toggleItalic().run(),
      active: editor.isActive("italic"),
      label: "Miring",
    },
    {
      icon: Heading2,
      action: () => editor.chain().focus().toggleHeading({ level: 2 }).run(),
      active: editor.isActive("heading", { level: 2 }),
      label: "Subjudul",
    },
    {
      icon: Heading3,
      action: () => editor.chain().focus().toggleHeading({ level: 3 }).run(),
      active: editor.isActive("heading", { level: 3 }),
      label: "Subjudul kecil",
    },
    {
      icon: List,
      action: () => editor.chain().focus().toggleBulletList().run(),
      active: editor.isActive("bulletList"),
      label: "Daftar",
    },
    {
      icon: ListOrdered,
      action: () => editor.chain().focus().toggleOrderedList().run(),
      active: editor.isActive("orderedList"),
      label: "Daftar bernomor",
    },
    {
      icon: Quote,
      action: () => editor.chain().focus().toggleBlockquote().run(),
      active: editor.isActive("blockquote"),
      label: "Kutipan",
    },
  ];

  function addLink() {
    const url = prompt(
      "Alamat tautan:",
      editor!.getAttributes("link").href ?? "",
    );

    if (url === null) return;

    if (url === "") {
      editor!.chain().focus().unsetLink().run();
      return;
    }

    editor!.chain().focus().setLink({ href: url, target: "_blank" }).run();
  }

  return (
    <div className="overflow-hidden rounded-md border border-slate-300 bg-white focus-within:border-brand-500">
      <div className="flex flex-wrap gap-0.5 border-b border-slate-200 bg-slate-50 p-1.5">
        {buttons.map(({ icon: Icon, action, active, label }) => (
          <button
            key={label}
            type="button"
            onClick={action}
            title={label}
            className={`rounded p-2 ${
              active
                ? "bg-brand-100 text-brand-700"
                : "text-slate-600 hover:bg-slate-200"
            }`}
          >
            <Icon size={16} />
          </button>
        ))}

        <button
          type="button"
          onClick={addLink}
          title="Tautan"
          className={`rounded p-2 ${editor.isActive("link") ? "bg-brand-100 text-brand-700" : "text-slate-600 hover:bg-slate-200"}`}
        >
          <LinkIcon size={16} />
        </button>

        <div className="mx-1 w-px bg-slate-300" />

        <button
          type="button"
          onClick={() => editor.chain().focus().undo().run()}
          title="Batalkan"
          className="rounded p-2 text-slate-600 hover:bg-slate-200"
        >
          <Undo size={16} />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().redo().run()}
          title="Ulangi"
          className="rounded p-2 text-slate-600 hover:bg-slate-200"
        >
          <Redo size={16} />
        </button>
      </div>

      <EditorContent editor={editor} />
    </div>
  );
}
