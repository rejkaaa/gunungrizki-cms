# BPR Gunung Rizki CMS

Situs web dan sistem manajemen konten (CMS) untuk **BPR Gunung Rizki**. Redaksi dan staf mengelola halaman, produk, artikel, laporan, dan pengumuman lewat panel admin, lalu hasilnya tampil di situs publik.

## Isi repositori

| Folder | Peran | Teknologi | Port dev |
| --- | --- | --- | --- |
| [`web`](web) | Situs publik | Next.js 16, React 19 | 3001 |
| [`admin`](admin) | Panel admin CMS | Vite, React, TypeScript | 5173 |
| [`api`](api) | REST API (prefiks `/api`) | NestJS 11, Prisma, PostgreSQL | 3000 |
| [`docs`](docs) | Dokumentasi Page Builder | Markdown | - |
| [`scripts`](scripts) | Uji kontrak Page Builder | Node test runner | - |

```
admin (5173) ──┐
               ├──►  api (3000)  ──►  PostgreSQL
web   (3001) ──┘
```

## Fitur utama

- **Page Builder**: halaman disusun dari blok (hero, formulir, visi dan misi, sejarah perusahaan, dan lainnya) dengan pratinjau langsung.
- **Produk**: tabungan, deposito, dan kredit, lengkap dengan syarat, manfaat, spesifikasi, dan suku bunga.
- **Artikel** dengan kategori, draf kerja, dan riwayat revisi.
- **Laporan dan dokumen** yang bisa diunduh, dengan kategori.
- **Pengumuman** dengan tingkat Critical, Important, dan Info, tampil sebagai pop-up dan lonceng di situs.
- **Slider**, **Media library**, menu navigasi, **Redirects**, dan **Site settings**.
- Manajemen pengguna dengan peran, **audit log**, dan **Trash** (sampah) untuk pemulihan.
- Skrip migrasi dari WordPress (artikel, media, PDF, laporan).

## Prasyarat

- Node.js 20.9 atau lebih baru dan npm
- Docker (untuk PostgreSQL lokal), atau PostgreSQL 16 yang sudah ada

## Menjalankan secara lokal

### 1. Database

```bash
docker compose up -d
```

Perintah ini menyalakan PostgreSQL 16 di `127.0.0.1:5432` (pengguna `cmsuser`, kata sandi `cmspassword`, database `gunungrizki_cms`) dan pgAdmin di `http://localhost:5050`. File ini khusus pengembangan lokal. Untuk server, pakai `docker-compose.prod.yml`.

### 2. API

```bash
cd api
cp .env.example .env
npm install
npm run db:generate
npm run db:migrate
npm run db:seed
npm run start:dev
```

Isi `api/.env`. Untuk database dari `docker-compose.yml`:

```
DATABASE_URL="postgresql://cmsuser:cmspassword@localhost:5432/gunungrizki_cms?schema=public"
```

Ganti juga `JWT_SECRET` dan `IP_SALT` dengan nilai acak. Penjelasan semua variabel ada di [Konfigurasi](#konfigurasi).

`npm run db:seed` membuat akun awal `admin@gunungrizki.co.id` dan `editor@gunungrizki.co.id`. Kata sandinya diambil dari `SEED_ADMIN_PASSWORD` dan `SEED_EDITOR_PASSWORD`. Bila dikosongkan di lokal, dipakai kata sandi bawaan pengembangan yang tertulis di `api/prisma/seed.ts`.

### 3. Panel admin

```bash
cd admin
npm install
npm run dev
```

Buka `http://localhost:5173` dan masuk dengan akun hasil seed.

### 4. Situs publik

```bash
cd web
npm install
npm run dev
```

Buka `http://localhost:3001`.

## Konfigurasi

### `api/.env`

| Variabel | Fungsi |
| --- | --- |
| `DATABASE_URL` | Koneksi PostgreSQL |
| `JWT_SECRET` | Rahasia penandatangan token, minimal 32 karakter |
| `NODE_ENV` | `development` atau `production` |
| `CORS_ORIGINS` | Daftar origin yang diizinkan, dipisah koma. Bawaan: admin (5173) dan web (3001) |
| `TRUSTED_PROXY_CIDRS` | IP atau CIDR proxy tepercaya di depan API. Kosongkan bila diakses langsung |
| `AUTH_COOKIE_SAME_SITE` | `lax` secara bawaan. Pakai `none` hanya jika admin dan API lintas situs lewat HTTPS |
| `FORM_ALLOWED_ACTION_ORIGINS` | Origin HTTPS yang boleh menerima kiriman formulir Page Builder |
| `SITE_URL` | Alamat situs publik |
| `IP_SALT` | Garam untuk hash alamat IP |
| `SEED_ADMIN_PASSWORD`, `SEED_EDITOR_PASSWORD` | Kata sandi akun awal. Wajib (minimal 12 karakter) bila `NODE_ENV=production` |

### `web` (opsional, lewat `web/.env.local`)

| Variabel | Fungsi | Bawaan |
| --- | --- | --- |
| `API_URL` | Alamat API untuk sisi server, juga dasar URL gambar | `http://localhost:3000/api` |
| `NEXT_PUBLIC_API_URL` | Alamat API untuk sisi browser | - |
| `NEXT_PUBLIC_SITE_URL` | Alamat kanonis situs | `http://localhost:3001` |

## Perintah berguna

| Lokasi | Perintah | Fungsi |
| --- | --- | --- |
| `api` | `npm test` | Uji unit (Jest) |
| `api` | `npm run test:e2e` | Uji end-to-end |
| `api` | `npm run db:studio` | Prisma Studio |
| `api` | `npm run build` lalu `npm run start:prod` | Build dan jalankan produksi |
| `admin` | `npm run build` | Cek tipe dan build |
| `admin` | `npm run check:page-builder-contract` | Uji kontrak Page Builder |
| `web` | `npm run build` lalu `npm start` | Build dan jalankan produksi |
| semua | `npm run lint` | Lint |

## Migrasi dari WordPress

Skrip ada di `api/scripts/migrasi` dan dijalankan berurutan dari folder `api`:

```bash
npm run migrasi:baca-wxr        # atau migrasi:baca-rest
npm run migrasi:unduh-media
npm run migrasi:impor-media
npm run migrasi:impor-pdf
npm run migrasi:impor-konten
npm run migrasi:impor-laporan
npm run migrasi:verifikasi
```

Isi `MIGRASI_USER_ID` di `api/.env` dengan ID pengguna admin sebelum menjalankannya.

## Demo di jaringan lokal

Agar perangkat lain di Wi-Fi yang sama bisa membuka situs dari komputermu:

1. Jalankan web dengan `npm run dev -- -H 0.0.0.0`.
2. Isi `API_URL` dan `NEXT_PUBLIC_API_URL` di `web/.env.local` dengan `http://<IP-LAN>:3000/api`.
3. Tambahkan `http://<IP-LAN>:3001` ke `CORS_ORIGINS` di API.
4. Sesuaikan `allowedDevOrigins` di `web/next.config.ts`.
5. Izinkan port 3000 dan 3001 di firewall (jaringan Private).

Perangkat lain lalu membuka `http://<IP-LAN>:3001`.

## Dokumentasi lain

- [Page Builder](docs/page-builder)

## Lisensi

Hak cipta BPR Gunung Rizki. Seluruh hak dilindungi.
