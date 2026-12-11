import css from "./Seo.module.css";

type Props = {
  /** true = disembunyikan dari pencarian (noindex). */
  checked: boolean;
  onChange: (value: boolean) => void;
};

/** Saklar tampil di pencarian. Menyembunyikan tidak menghapus halaman. */
export function NoindexToggle({ checked, onChange }: Props) {
  const visible = !checked;
  return (
    <div className={css.vis}>
      <div className={css.visText}>
        <strong>Search visibility</strong>
        <span>
          {visible
            ? "Tampil di Google dan masuk ke sitemap."
            : "Disembunyikan dari Google dan sitemap (noindex). Tetap bisa dibuka lewat tautan. Berlaku setelah Google memeriksa ulang."}
        </span>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={visible}
        aria-label="Show in search results"
        className={css.switch}
        onClick={() => onChange(visible)}
      />
    </div>
  );
}
