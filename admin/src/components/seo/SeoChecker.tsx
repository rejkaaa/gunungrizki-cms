import { useState } from "react";
import { CheckCircle2, ChevronDown, CircleAlert, TriangleAlert } from "lucide-react";
import type { SeoItem, SeoSummary } from "./seoChecks";
import css from "./Seo.module.css";

const ICON = {
  ok: <CheckCircle2 size={18} aria-hidden />,
  warn: <TriangleAlert size={18} aria-hidden />,
  bad: <CircleAlert size={18} aria-hidden />,
};
const STATUS_TEXT = { ok: "Good", warn: "Needs attention", bad: "Needs fixing" };

function Group({
  title,
  tone,
  items,
  defaultOpen,
}: {
  title: string;
  tone: "good" | "warn" | "bad";
  items: SeoItem[];
  defaultOpen: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  if (!items.length) return null;
  return (
    <div className={css.group}>
      <button type="button" className={css.groupHead} aria-expanded={open} onClick={() => setOpen(!open)}>
        <span>{title}</span>
        <span className={`${css.count} ${css[`count_${tone}`]}`}>{items.length}</span>
        <ChevronDown size={16} className={`${css.chev} ${open ? "" : css.chevClosed}`} aria-hidden />
      </button>
      {open && (
        <ul className={css.list}>
          {items.map((item) => (
            <li key={item.label} className={`${css.item} ${css[item.status]}`}>
              {ICON[item.status]}
              <span>
                <span className={css.srOnly}>{STATUS_TEXT[item.status]}: </span>
                {item.label}
                {item.hint && <small className={css.hint}>{item.hint}</small>}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Daftar pemeriksaan: yang perlu perhatian terbuka, yang lolos tertutup. */
export function SeoChecklist({ summary }: { summary: SeoSummary }) {
  return (
    <div className={css.checks} aria-label="SEO checks">
      <Group
        title="Needs attention"
        tone={summary.tone === "good" ? "warn" : summary.tone}
        items={summary.fix}
        defaultOpen
      />
      <Group title="Passed" tone="good" items={summary.ok} defaultOpen={summary.fix.length === 0} />
    </div>
  );
}
