
import { useId, useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";

const STORE_KEY = "page-builder-inspector-sections";

function readStore(): Record<string, boolean> {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(STORE_KEY) ?? "{}");
    return parsed && typeof parsed === "object" ? (parsed as Record<string, boolean>) : {};
  } catch {
    return {};
  }
}

function writeStore(id: string, open: boolean) {
  try {
    window.localStorage.setItem(STORE_KEY, JSON.stringify({ ...readStore(), [id]: open }));
  } catch {
    /* penyimpanan tidak tersedia: bagian tetap bekerja tanpa mengingat status */
  }
}

/**
 * Bagian inspector yang bisa dilipat. Status buka/tutup diingat per `id` di browser ini.
 * Isi tetap terpasang saat tertutup, jadi isian dan fokus tidak hilang.
 */
export function InspectorSection({
  id,
  title,
  children,
  defaultOpen = true,
  summary,
  action,
}: {
  id: string;
  title: string;
  children: ReactNode;
  defaultOpen?: boolean;
  /** Ringkasan nilai yang tampil di header saat bagian tertutup. */
  summary?: ReactNode;
  action?: ReactNode;
}) {
  const uid = useId();
  const [open, setOpen] = useState(() => readStore()[id] ?? defaultOpen);
  const toggle = () => {
    setOpen((state) => {
      writeStore(id, !state);
      return !state;
    });
  };

  return (
    <section className={`pbi-section ${open ? "is-open" : ""}`}>
      <div className="pbi-section-head">
        <h3>
          <button
            type="button"
            id={`${uid}-head`}
            aria-expanded={open}
            aria-controls={`${uid}-body`}
            onClick={toggle}
          >
            <span className="pbi-section-title">{title}</span>
            {!open && summary ? <span className="pbi-section-summary">{summary}</span> : null}
            <ChevronDown className="pbi-section-chevron" size={14} aria-hidden="true" />
          </button>
        </h3>
        {action ? <div className="pbi-section-action">{action}</div> : null}
      </div>
      <div
        className="pbi-section-body"
        id={`${uid}-body`}
        role="region"
        aria-labelledby={`${uid}-head`}
        inert={!open}
      >
        <div className="pbi-section-inner">
          <div className="pbi-section-content">{children}</div>
        </div>
      </div>
    </section>
  );
}
