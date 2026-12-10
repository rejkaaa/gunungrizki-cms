import css from "./Seo.module.css";

type Props = {
  checked: boolean;
  onChange: (value: boolean) => void;
};

/** Pilihan menyembunyikan halaman dari hasil pencarian. Tidak menghapus halaman. */
export function NoindexToggle({ checked, onChange }: Props) {
  return (
    <label className={css.noindex}>
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span>
        <strong>Sembunyikan dari hasil pencarian Google</strong>
        <small>
          Halaman tetap bisa dibuka lewat tautan, tetapi tidak ditampilkan di Google
          dan tidak dimasukkan ke sitemap. Perubahan baru berlaku setelah Google
          memeriksa ulang halaman.
        </small>
      </span>
    </label>
  );
}
