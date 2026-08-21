import { diffWords } from "diff";

function stripHtml(html: string) {
  return html
    .replace(/<\/(p|h2|h3|li|blockquote)>/g, "\n")
    .replace(/<[^>]*>/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function DiffView({ lama, baru }: { lama: string; baru: string }) {
  const parts = diffWords(stripHtml(lama), stripHtml(baru));
  const adaPerubahan = parts.some((p) => p.added || p.removed);

  if (!adaPerubahan) {
    return (
      <p className="rounded-md bg-slate-50 p-4 text-sm text-slate-500">
        Tidak ada perbedaan isi antara kedua versi.
      </p>
    );
  }

  return (
    <div className="whitespace-pre-wrap rounded-md border border-slate-200 bg-white p-4 text-sm leading-relaxed">
      {parts.map((part, i) => {
        if (part.added) {
          return (
            <span key={i} className="bg-emerald-100 text-emerald-900">
              {part.value}
            </span>
          );
        }

        if (part.removed) {
          return (
            <span key={i} className="bg-red-100 text-red-900 line-through">
              {part.value}
            </span>
          );
        }

        return (
          <span key={i} className="text-slate-600">
            {part.value}
          </span>
        );
      })}
    </div>
  );
}
