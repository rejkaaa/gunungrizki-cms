# Handoff Implementasi Blok Sejarah Perusahaan

## Konteks tugas

Tambahkan modul **Sejarah Perusahaan** sebagai blok baru di Page Builder BPR Gunung Rizki. Desain visual telah dibuat terpisah oleh Claude dan akan diberikan bersama dokumen ini. Implementasi harus menyesuaikan desain itu dengan arsitektur repository, bukan mengganti seluruh editor atau mengarang ulang desain.

Sebelum mengubah kode, baca [`ARSITEKTUR-PAGE-BUILDER.md`](./ARSITEKTUR-PAGE-BUILDER.md). Dokumen arsitektur menjelaskan data layout, grid, callback, editor, API, dan renderer publik.

## Sasaran implementasi

- Admin dapat menambahkan blok Sejarah Perusahaan dari **Blok satuan**.
- Admin dapat mengatur isi sejarah dari inspector Page Builder dengan mengikuti desain yang diberikan.
- Isi disimpan sebagai `props` pada blok dalam `Page.layoutData` halaman yang sedang diedit.
- Website publik merender isi blok sesuai desain di desktop dan mobile.
- Preview publik di CMS memakai renderer web yang sama sehingga tampilannya representatif.
- Blok lama, alur simpan/publish, undo/redo, pengaturan posisi grid, dan data halaman lama tetap bekerja.

Tidak ada kebutuhan yang diketahui untuk endpoint baru, tabel sejarah tersendiri, atau migrasi Prisma. Konten sejarah adalah konten satu halaman, sehingga gunakan `layoutData` kecuali desain/spec yang diberikan jelas membutuhkan penggunaan data lintas halaman.

## Component ID dan rancangan data

Gunakan ID blok yang konsisten di seluruh aplikasi. Rekomendasi awal: **`company-history`**. Jangan memakai beberapa variasi seperti `history`, `companyTimeline`, dan `company-history` pada tempat berbeda.

Blok ini kemungkinan berupa kronologi perusahaan dengan beberapa entri berurutan. Bentuk props perlu mengikuti kebutuhan desain yang diberikan. Rancangan minimal berikut adalah titik awal, **bukan kontrak yang boleh dipaksakan bila desain menyatakan lain**:

```ts
type CompanyHistoryProps = {
  title: string;
  description?: string;
  entries: Array<{
    id: string;
    year: string;
    title: string;
    description: string;
    // Hanya jika desain meminta gambar per entri:
    mediaId?: string;
  }>;
};
```

Sesuaikan nama/jenis field dengan konten dan kontrol dalam desain. Pertahankan nama properti yang sama di inspector, default props, API sanitizer, editor preview, dan renderer publik. Buat `id` stabil untuk setiap entri agar mengedit atau mengurutkan satu entri tidak mengganti identitas seluruh daftar. Urutan array harus menjadi urutan kronologi pada website.

Sebelum menetapkan schema, petakan setiap kontrol desain menjadi properti data: teks heading, pengantar, entri kronologi, urutan, aset opsional, variasi visual yang memang dapat dikonfigurasi. Jangan menyimpan nilai visual statis yang memang bagian dari desain ke database sebagai setting editor jika tidak perlu.

## File dan integrasi yang harus diperiksa

### CMS / admin

| File | Perubahan yang diperlukan |
| --- | --- |
| `admin/src/features/pages/page-layout.ts` | Tambahkan component ke union `PAGE_BLOCK_TYPES`; tambahkan ke `ESSENTIAL_BLOCK_TYPES` agar muncul di drawer. Tinjau `hasRenderablePageContent()`. |
| `admin/src/components/pages/page-builder/block-utils.tsx` | Tambahkan definisi blok: label, deskripsi, icon, ukuran awal, dan `props` default. |
| `admin/src/components/pages/page-builder/block-model.ts` | Biasanya tidak perlu diubah: factory sudah menggunakan `TOOL_BY_TYPE`. Ubah hanya bila model baru memang memerlukan inisialisasi khusus. |
| `admin/src/components/pages/page-builder/BlockLibraryDrawer.tsx` | Biasanya otomatis menampilkan blok dari `ESSENTIAL_TOOLS`; pastikan tidak ada filter tambahan yang mengecualikannya. |
| `admin/src/components/pages/PageBuilder.tsx` | Sambungkan inspector khusus, props update, hapus, tutup, media picker (jika dipakai), serta posisi grid. Tambahkan blok ke daftar `needsSettings` bila inspector perlu dibuka sesudah penambahan. |
| `admin/src/components/pages/page-builder/CompanyHistoryInspector.tsx` | File khusus yang disarankan untuk form konten dan manajemen entri. Gunakan callback dari `PageBuilder`; jangan mengelola salinan data terpisah yang tidak tersimpan. |
| `admin/src/components/pages/page-builder/EditorBlock.tsx` | Tambahkan preview kanvas yang ringkas dan mudah dipilih. Jangan biarkan item timeline atau tautan preview mengganggu drag/resize/select. |
| `admin/src/components/pages/page-builder/PageBuilder.module.css` atau CSS module khusus | Letakkan style inspector di CSS module fitur tersendiri jika desain punya banyak style. Kanvas menggunakan style editor; jangan mencampurnya dengan CSS publik. |

Inspector khusus lebih aman daripada menambah banyak kondisi ke `new-block-inspector.tsx`, yang saat ini menggabungkan accordion, feature-card, callout, dan Jaringan Kantor. Gunakan shell sidebar yang sudah ada (`RightSidebar`/`DialogShell`) daripada membuat sidebar kedua.

### API

| File | Perubahan yang diperlukan |
| --- | --- |
| `api/src/modules/pages/page-layout.util.ts` | Tambahkan `company-history` ke allowlist `PAGE_BLOCK_TYPES`; tambahkan cabang `sanitizeBlock()` yang hanya mengembalikan props yang didukung, membatasi jumlah/panjang entri, memvalidasi jenis data, dan membersihkan input HTML/URL bila digunakan. |
| `api/src/modules/pages/pages.service.ts` | Perluas `validateLayoutMedia()` serta `withLayoutMedia()` hanya jika setiap entri memiliki media bersarang. Tanpa media bersarang, tidak perlu perubahan service. |
| `api/prisma/schema.prisma` | Tidak perlu perubahan untuk props JSON. Jangan membuat migration untuk blok biasa. |

API sanitizer penting: API mengembalikan objek `props` yang telah dibangun ulang per jenis blok. Properti yang tidak disalin pada cabang sanitizer dapat hilang saat save. Mengubah admin saja tidak cukup.

### Website publik

| File | Perubahan yang diperlukan |
| --- | --- |
| `web/src/lib/page-layout.ts` | Tambahkan `company-history` pada union `PageBlockType`. |
| `web/src/components/page-layout/PageLayoutRenderer.tsx` | Tambahkan renderer untuk component baru pada `BlockContent()`, atau render komponen khusus. Pastikan data kosong tidak menghasilkan error. |
| `web/src/components/page-layout/blocks/company-history/CompanyHistory.tsx` (opsional, disarankan) | Komponen presentasi kronologi agar rendering terpisah dan dapat dipakai juga oleh kanvas editor jika memang kompatibel. |
| `web/src/components/page-layout/blocks/company-history/CompanyHistory.module.css` (opsional) | CSS responsif, aksesibel, dan mengikuti token/theme section. |
| `web/src/components/page-layout/PageLayoutRenderer.module.css` | Ubah hanya jika style perlu berada di stylesheet renderer bersama; lebih baik style fitur kompleks dipisah. |

`PageLayoutRenderer` adalah Server Component. Bila timeline hanya menampilkan konten statis, pertahankan sebagai server-rendered markup. Gunakan interaksi client hanya jika desain benar-benar memerlukan interaksi.

## Ketentuan desain dan pengalaman editor

- Desain yang diberikan Claude adalah referensi visual untuk modul baru. Pertahankan proporsi, hierarki, tipografi, warna, bentuk, ilustrasi, dan responsivitasnya sedekat mungkin, sambil menyesuaikan dengan struktur proyek.
- Bedakan **editor inspector**, **preview kanvas**, dan **render website publik**. Inspector mengubah props; kanvas membantu menyusun posisi; renderer publik adalah implementasi visual final.
- Daftar entri kronologi harus dapat ditambah, diedit, dihapus, dan diurutkan jika desain/brief mengharuskannya. Gunakan update array immutable dan ID stabil. Jangan menambahkan library drag-and-drop baru untuk daftar kecil tanpa kebutuhan desain yang jelas; tombol naik/turun atau kontrol desain yang sudah ada dapat digunakan.
- Kontrol yang mengubah teks/entri harus memperbarui layout melalui callback PageBuilder sehingga undo/redo, save, dan publish tetap konsisten.
- Pastikan empty state terlihat baik saat blok baru dibuat dengan entries kosong. Jangan mengisi riwayat faktual perusahaan dengan tahun atau peristiwa rekaan.
- Tangani daftar panjang dan teks panjang. Di mobile, kronologi harus mengalir vertikal dan tidak menyebabkan lebar halaman melampaui viewport.
- Gunakan warna dan surface dari tema section (`--page-ink`, `--page-muted`, `--page-surface`, `--page-line`, `--page-link`). Hindari warna yang tidak kontras saat preview gelap.
- Gunakan elemen semantik (`section`, heading, ordered list/list item bila sesuai) dan jangan mengandalkan warna saja untuk membedakan milestone.

## Jika desain memakai aset gambar

Gunakan Media Library CMS, bukan URL lokal dari komputer atau path filesystem. Pilih salah satu kontrak media dan implementasikan ujung ke ujung:

1. Simpan ID pada properti media top-level yang sudah dikenali API bila satu gambar cukup; atau
2. Untuk gambar per milestone, simpan referensi per entri dan perluas API service agar ID bersarang ikut divalidasi dan objek media ikut dilengkapi saat layout dibaca.

Jangan menganggap `mediaId` di dalam `entries[]` otomatis didukung. Dukungan API sekarang hanya memeriksa `props.mediaId` dan `props.mediaIds` pada level blok. Pastikan alt text mengikuti metadata media atau properti yang memang disimpan oleh schema.

## Kriteria selesai

- `company-history` muncul di drawer blok dan dapat ditambahkan ke section.
- Inspector mengedit props yang sama dengan yang disimpan dalam `layoutData`.
- Entri timeline dapat dipelihara sesuai kemampuan yang ditetapkan desain dan urutan tampil konsisten.
- API menerima dan menyanitasi component serta props; save lalu reload tidak menghilangkan nilai.
- Layout tanpa blok baru dan halaman existing tetap dapat dibuka dan disimpan.
- Kanvas, preview publik desktop/mobile, dan halaman publik dapat merender state berisi data serta state kosong.
- Referensi media (jika ada) bertahan setelah reload dan menggunakan media yang valid.
- Editor tetap dapat memilih, drag, resize, undo/redo, dan menyimpan blok.
- Tidak ada endpoint, model database, atau migration baru kecuali ada kebutuhan yang berbeda dari asumsi dokumen ini dan telah dikonfirmasi.

## Instruksi untuk Claude

1. Baca dokumen arsitektur ini dan dokumen `ARSITEKTUR-PAGE-BUILDER.md`.
2. Periksa semua file desain yang diberikan pengguna; identifikasi mana yang berupa tampilan inspector CMS dan mana yang berupa tampilan website publik.
3. Buat mapping visual ke props sebelum menulis code. Tandai field yang tidak diketahui daripada mengarang fakta sejarah.
4. Implementasikan blok sebagai tambahan modular mengikuti checklist. Jangan mengganti `PageBuilder.tsx` atau `PageLayoutRenderer.tsx` secara keseluruhan.
5. Pertahankan kontrak dan modul yang ada. Bila desain membutuhkan perubahan data, jelaskan perubahan schema props dan dampaknya sebelum menerapkannya.
6. Laporkan file yang dibuat/diubah, perilaku editor/API/public yang disentuh, dan pemeriksaan yang dilakukan.

