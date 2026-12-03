# Arsitektur Page Builder BPR Gunung Rizki

Dokumen ini adalah peta teknis proyek untuk AI atau developer yang tidak dapat membuka repository. Baca dokumen ini sebelum mengubah blok Page Builder. Untuk pekerjaan blok **Sejarah Perusahaan**, baca juga [`SEJARAH-PERUSAHAAN-HANDOFF.md`](./SEJARAH-PERUSAHAAN-HANDOFF.md).

## Gambaran sistem

Page Builder menyimpan susunan halaman dan pengaturan blok sebagai JSON `Page.layoutData`. Blok bukan record database tersendiri. CMS membuat dan mengedit JSON itu, API membersihkan serta memvalidasinya, lalu website publik membaca data yang sama melalui `PageLayoutRenderer`.

```mermaid
flowchart LR
  A[Block Library CMS] --> B[PageBuilder state]
  B --> C[Inspector / editor kanvas]
  C --> B
  B --> D[POST atau PATCH /pages]
  D --> E[sanitizePageLayout API]
  E --> F[Page.layoutData JSON]
  F --> G[API memuat dan melengkapi relasi media]
  G --> H[PublicPagePreview CMS]
  G --> I[PageLayoutRenderer website publik]
```

Tidak ada API atau tabel terpisah untuk konten sebuah blok. Gunakan model ini kecuali fitur memang memerlukan data yang dipakai lintas halaman atau relasi database tersendiri.

## Data layout dan grid

Satu layout memiliki `version` dan daftar `sections`. Section memiliki pengaturan tema, padding, tinggi minimum desktop/mobile, serta daftar `blocks`. Setiap blok memiliki `id`, `component`, posisi dan ukuran grid desktop, posisi dan ukuran grid mobile, `zIndex`, `manualHeight`, serta `props`.

Contoh ringkas:

```json
{
  "version": 2,
  "sections": [
    {
      "id": "section-id",
      "minRows": 8,
      "mobileMinRows": 8,
      "padding": 13,
      "themeMode": "auto",
      "backgroundColor": "#ffffff",
      "color": "#263238",
      "blocks": [
        {
          "id": "block-id",
          "component": "text",
          "x": 0,
          "y": 0,
          "w": 12,
          "h": 4,
          "zIndex": 1,
          "manualHeight": false,
          "mobile": {
            "x": 0,
            "y": 0,
            "w": 8,
            "h": 4,
            "zIndex": 1,
            "manualHeight": false
          },
          "props": { "html": "<p>Contoh</p>" }
        }
      ]
    }
  ]
}
```

Ketentuan grid saat ini:

- Desktop: 24 kolom; editor memakai artboard 1920 px.
- Mobile: 8 kolom; artboard preview mobile 390 px.
- Grid editor: sel 64 × 38 px dengan gap 13 px.
- `x`, `y`, `w`, dan `h` adalah unit grid, bukan piksel.
- API menerima layout versi 1 dan 2, lalu menormalkan hasil menjadi versi 2.
- API membatasi jumlah section, blok, ukuran, posisi, serta nilai berdasarkan validator di `page-layout.util.ts`.

Jangan mengubah koordinat grid atau struktur placement hanya untuk menyesuaikan tampilan sebuah blok. Tampilan blok harus responsif di dalam kotak grid yang sudah disediakan.

## Alur CMS

### Orkestrator

`admin/src/components/pages/PageBuilder.tsx` adalah pengatur utama editor. File ini menangani pemilihan blok dan section, perubahan props, tambah/hapus/duplikasi blok, undo/redo, mode desktop/mobile, zoom, penyimpanan, preview, dan pemilihan panel inspector. Hindari menaruh keseluruhan UI fitur baru di file ini; tambahkan komponen khusus lalu integrasikan melalui callback yang sudah tersedia.

`PageBuilder` menerima `value`, `onChange`, dan callback `onSave`. Penyimpanan aktual tetap ditangani halaman editor melalui callback itu; komponen blok hanya mengubah nilai layout.

### Modul umum yang relevan

| File | Tanggung jawab |
| --- | --- |
| `admin/src/features/pages/page-layout.ts` | Tipe layout CMS, daftar tipe blok, grid, normalisasi layout, dan pemeriksaan konten yang dapat dirender. |
| `admin/src/components/pages/page-builder/block-utils.tsx` | `TOOL_DEFINITIONS`, properti awal tiap blok, icon, dan helper UI/style yang dipakai editor. |
| `admin/src/components/pages/page-builder/block-model.ts` | Factory section/blok; properti awal blok diambil dari `TOOL_BY_TYPE`. |
| `admin/src/components/pages/page-builder/BlockLibraryDrawer.tsx` | Daftar blok satuan dan template section yang dapat ditambahkan. |
| `admin/src/components/pages/page-builder/PageSectionGrid.tsx` | Kanvas grid CMS, drag, resize, dan layout desktop/mobile. |
| `admin/src/components/pages/page-builder/EditorBlock.tsx` | Preview blok pada kanvas editor dan kontrol pemilihan/edit. |
| `admin/src/components/pages/page-builder/RightSidebar.tsx` | Kerangka panel inspector kanan, termasuk pengaturan posisi dan ukuran grid. |
| `admin/src/components/pages/page-builder/DialogShell.tsx` | Wrapper drawer/dialog/inspector yang sudah digunakan editor. |
| `admin/src/components/pages/page-builder/inspectors.tsx` | Barrel export inspector gambar, tombol, teks, dan daftar artikel. |
| `admin/src/components/pages/page-builder/PageBuilder.module.css` | Gaya khusus shell/orchestrator Page Builder. |

Inspector blok saat ini diintegrasikan secara kondisional dari `PageBuilder.tsx`. Beberapa blok memiliki file khusus, misalnya `ArticleFeedInspector.tsx` dan `pdf-inspector.tsx`; accordion, feature-card, callout, dan office-locations memakai `new-block-inspector.tsx`. Fitur baru boleh memakai inspector khusus agar perubahan tidak memperbesar file inspector gabungan.

Semua perubahan isi harus tetap masuk melalui callback `onPropsChange`/`updateBlockProps` supaya state layout, undo/redo, dirty state, dan save tetap bekerja. Ubah array props secara immutable dan pertahankan `id` item saat mengedit daftar berulang.

### Dua jenis preview

1. **Kanvas editor:** `EditorBlock.tsx` menampilkan preview dan kontrol editor di dalam grid. Konten preview tidak boleh merusak pemilihan, drag, atau resize blok. Inline-edit harus dikecualikan dari gesture drag sesuai pola yang sudah digunakan oleh `PageSectionGrid`.
2. **Preview publik di CMS:** `PublicPagePreview.tsx` menggunakan `PageLayoutRenderer` dari web untuk merender layout yang sama dalam viewport desktop atau mobile. Ini adalah referensi tampilan publik yang lebih akurat daripada preview ringkas kanvas.

Untuk mengurangi perbedaan hasil, buat renderer presentasi blok yang dapat dipakai ulang bila aman. Jika preview kanvas memang sengaja disederhanakan, pastikan preview publik tetap menampilkan implementasi publik sebenarnya.

## Alur API dan penyimpanan

API halaman berada di `api/src/modules/pages/`.

- `pages.controller.ts`: endpoint halaman termasuk `POST /pages` dan `PATCH /pages/:id`.
- `pages.service.ts`: memanggil `sanitizePageLayout()` sebelum menyimpan `layoutData`, memvalidasi referensi media, dan menambahkan data media saat halaman dibaca.
- `page-layout.util.ts`: allowlist tipe blok dan sanitasi props untuk setiap `component`.
- `api/prisma/schema.prisma`: `Page.layoutData` bertipe `Json?`.

**Konsekuensi penting:** jika `component` baru belum masuk ke allowlist dan `switch` sanitizer API, API akan menolak tipe itu. Jika properti baru tidak dikembalikan oleh cabang sanitizer yang sesuai, properti tersebut tidak akan bertahan setelah save/read. Karena data berada di JSON, blok biasa tidak memerlukan migrasi database.

### Referensi media

Saat ini API mengenali `props.mediaId` dan `props.mediaIds` pada level teratas blok. API memvalidasi ID tersebut dan mengisi `props.media` atau `props.mediaItems` saat data dibaca. Referensi media yang ditaruh bersarang, misalnya `props.entries[n].mediaId`, **belum otomatis tervalidasi atau dilengkapi**.

Jika blok baru memakai gambar per item, implementasi harus memperluas validasi/enrichment `validateLayoutMedia()` dan `withLayoutMedia()` di `pages.service.ts`, atau merancang struktur props yang mengikuti pola media top-level yang didukung. Jangan hanya menyimpan URL file mentah dari browser.

## Alur website publik

| File | Tanggung jawab |
| --- | --- |
| `web/src/lib/page-layout.ts` | Tipe layout yang diterima renderer web. Daftar `PageBlockType` harus mengenali component baru. |
| `web/src/components/page-layout/PageLayoutRenderer.tsx` | Memilih renderer berdasarkan `block.component`, membungkus setiap blok dengan ukuran/posisi grid, dan merender semua section. |
| `web/src/components/page-layout/PageLayoutRenderer.module.css` | Grid responsif serta gaya publik blok. |

Renderer `PageLayoutRenderer` adalah Server Component. Tambahkan rendering blok baru sebagai komponen React yang kompatibel dengan server; hindari API browser atau state client kecuali interaksi memang memerlukannya. Jika membutuhkan interaksi client, pisahkan bagian interaktif sebagai komponen client kecil.

Gunakan CSS custom properties section yang tersedia agar warna komponen mengikuti tema section:

- `--page-ink`
- `--page-muted`
- `--page-surface`
- `--page-surface-raised`
- `--page-line`
- `--page-link`
- `--page-action-ink`

Style harus bekerja untuk desktop dan mobile, tema terang/gelap, teks panjang, data kosong, dan daftar dengan panjang berbeda. Jangan menaruh layout baru di luar kotak grid blok tanpa alasan karena itu dapat bertabrakan dengan blok lain.

## Checklist menambahkan blok baru

Untuk blok baru seperti `company-history`, audit dan sinkronkan semua tempat berikut. Nama component harus persis sama di CMS, API, dan web.

1. **Tipe admin** — tambahkan component ke `PAGE_BLOCK_TYPES` dan, jika harus tampil di drawer, `ESSENTIAL_BLOCK_TYPES` pada `admin/src/features/pages/page-layout.ts`.
2. **Tipe web** — tambahkan component ke `PageBlockType` pada `web/src/lib/page-layout.ts`.
3. **Tool/default** — tambahkan `ToolDefinition` ke `TOOL_DEFINITIONS` di `block-utils.tsx` (label, deskripsi, icon, ukuran awal, props awal). Factory `block-model.ts` akan mengambil default ini.
4. **Library** — pastikan component masuk `ESSENTIAL_BLOCK_TYPES` agar dapat dipilih dari `BlockLibraryDrawer`; jangan menambahnya sebagai template tanpa permintaan.
5. **Pembuatan dan inspector** — pastikan `PageBuilder.addBlock()` membuka panel inspector yang sesuai dan callback update/delete/close/posisi tersambung.
6. **Preview kanvas** — tambah cabang di `EditorBlock.tsx` atau komponen preview khusus.
7. **Konten dianggap layak render** — evaluasi pemeriksaan `hasRenderablePageContent()` pada tipe admin. Blok dapat dianggap kosong oleh sistem jika tidak ditambahkan di sini.
8. **API** — tambahkan component ke `PAGE_BLOCK_TYPES` dan implementasikan sanitasi props di `sanitizeBlock()` pada `api/src/modules/pages/page-layout.util.ts`. Gunakan batas panjang, batas daftar, enum allowlist, dan sanitasi HTML/URL/media yang sesuai.
9. **Data media bersarang** — jika diperlukan, perluas `validateLayoutMedia()` dan `withLayoutMedia()` di `pages.service.ts`.
10. **Website publik** — tambahkan branch di `BlockContent()` pada `web/src/components/page-layout/PageLayoutRenderer.tsx` dan CSS-nya.
11. **Kompatibilitas** — pastikan layout lama yang tidak memiliki blok baru tetap berfungsi dan props tak dikenal tidak diperlukan untuk merendernya.
12. **Validasi** — cek sanitasi/API, editor canvas, preview desktop/mobile, dan halaman publik setelah implementasi.

## Batas yang harus dijaga

- Jangan menyimpan state editor sementara seperti tab aktif, hover, atau selected block ke `layoutData`.
- Jangan mengubah `version` layout atau bentuk placement untuk menambah satu jenis blok.
- Jangan mengubah API/database menjadi sumber data terpisah untuk konten yang hanya milik satu halaman.
- Jangan menyisipkan HTML mentah tanpa sanitasi. Gunakan teks biasa bila format rich text tidak diperlukan.
- Jangan menghapus atau mengganti implementasi blok lama sebagai efek samping.
- Jangan mengubah navbar, permission CMS, atau sistem publish kecuali desain fitur memang mensyaratkannya.

