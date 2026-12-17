import { useState, type FormEvent } from "react";
import { LoaderCircle, Plus } from "lucide-react";
import { toast } from "sonner";
import { getApiErrorMessage } from "@/lib/api";
import {
  useCreateRedirect,
  useDeleteRedirect,
  useRedirects,
} from "@/features/redirects/useRedirects";
import { useAuth } from "@/features/auth/AuthContext";
import { SeoTabs } from "@/components/seo/SeoTabs";
import base from "./SiteSettingsPage.module.css";
import s from "./RedirectsPage.module.css";

// Sama dengan aturan di API: alamat internal, bukan "//domain" atau "/\\domain".
const INTERNAL_PATH = /^(?!.*\/\.\.(?:\/|$))\/(?![/\\])[A-Za-z0-9\-._~%/]*$/;

const DATE = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric" });

export function RedirectsPage() {
  const { data, isLoading, isError, error, refetch } = useRedirects();
  const { user } = useAuth();
  const isAdmin = user?.role === "ADMIN";
  const create = useCreateRedirect();
  const remove = useDeleteRedirect();
  const [fromPath, setFromPath] = useState("");
  const [toPath, setToPath] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    const from = fromPath.trim();
    const to = toPath.trim();
    if (!INTERNAL_PATH.test(from) || !INTERNAL_PATH.test(to)) {
      toast.error('Alamat harus diawali "/" dan tanpa nama domain');
      return;
    }
    try {
      await create.mutateAsync({ fromPath: from, toPath: to });
      setFromPath("");
      setToPath("");
      toast.success("Pengalihan ditambahkan");
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  }

  async function hapus(id: string) {
    try {
      await remove.mutateAsync(id);
      toast.success("Pengalihan dihapus");
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  }

  return (
    <div className={base.page}>
      <div className={base.workspace}>
        <header>
          <h1 className={base.heading}>SEO Settings</h1>
          <p className={base.summary}>
            Pengunjung dan Google yang membuka alamat lama otomatis dibawa ke alamat baru
            (pengalihan permanen). Pengalihan dibuat otomatis saat alamat (slug) artikel
            atau halaman yang sudah terbit diubah. Kamu juga bisa menambahkannya sendiri,
            misalnya untuk alamat lama dari WordPress.
          </p>
        </header>

        <SeoTabs redirectCount={data?.length} />

        {isAdmin && (
        <section className={base.panel} aria-label="Add redirect">
          <div className={base.panelHeader}>
            <h2 className={base.panelTitle}>Add manual redirect</h2>
          </div>
          <form className={`${base.panelBody} ${s.form}`} onSubmit={(event) => void submit(event)}>
            <label className={s.field}>
              From (old path)
              <input
                className={s.input}
                value={fromPath}
                onChange={(event) => setFromPath(event.target.value)}
                placeholder="/artikel/judul-lama"
                required
              />
            </label>
            <label className={s.field}>
              To (new path)
              <input
                className={s.input}
                value={toPath}
                onChange={(event) => setToPath(event.target.value)}
                placeholder="/artikel/judul-baru"
                required
              />
            </label>
            <button type="submit" className={base.save} disabled={create.isPending}>
              {create.isPending ? <LoaderCircle size={14} className="animate-spin" /> : <Plus size={14} />}
              Add
            </button>
          </form>
          <p className={base.helper} style={{ padding: "0 20px 16px" }}>
            Tulis alamat di dalam situs saja, diawali “/”, tanpa nama domain.
          </p>
        </section>
        )}

        <section className={base.panel} aria-label="Redirect list">
          <div className={base.panelHeader}>
            <h2 className={base.panelTitle}>Redirect list {data ? `(${data.length})` : ""}</h2>
          </div>
          {isLoading ? (
            <p className={s.empty}>
              <LoaderCircle size={14} className="animate-spin" /> Loading…
            </p>
          ) : isError ? (
            <div className={s.empty} role="alert">
              {getApiErrorMessage(error)}{" "}
              <button type="button" className={s.remove} onClick={() => void refetch()}>
                Try again
              </button>
            </div>
          ) : !data?.length ? (
            <p className={s.empty}>No redirects yet.</p>
          ) : (
            <div className={s.scroll}>
              <table className={s.table}>
                <thead>
                  <tr>
                    <th>From</th>
                    <th>To</th>
                    <th>Created</th>
                    {isAdmin && (
                      <th>
                        <span className="sr-only">Actions</span>
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {data.map((row) => (
                    <tr key={row.id}>
                      <td>{row.fromPath}</td>
                      <td>{row.toPath}</td>
                      <td>
                        <span className={`${s.badge} ${row.auto ? s.badgeAuto : ""}`}>
                          {row.auto ? "Automatic" : "Manual"}
                        </span>{" "}
                        {DATE.format(new Date(row.createdAt))}
                      </td>
                      {isAdmin && (
                        <td>
                          <button
                            type="button"
                            className={s.remove}
                            onClick={() => void hapus(row.id)}
                            disabled={remove.isPending}
                          >
                            Delete
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
