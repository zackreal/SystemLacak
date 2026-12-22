# Bumi Charcoal: Website B2B & Portal Tracking Ekspor

**[Buka demo langsung](https://zackreal.github.io/SystemLacak/)** · [Masuk ke portal](https://zackreal.github.io/SystemLacak/login/)

Website dan sistem pelacakan order untuk PT Bumi Perkasa Nanjaya, eksportir briket arang tempurung kelapa. Calon pembeli meminta penawaran lewat website, lalu order dipantau dari produksi sampai tiba di pelabuhan tujuan. Dibuat sebagai proyek capstone Sistem Informasi, UPN "Veteran" Jakarta.

![Beranda](docs/beranda.jpg)

## Coba demonya

Di halaman login, klik **Client**, **Admin**, atau **Owner**, lalu **Sign in**. Datanya contoh dan hanya tersimpan di browser Anda, jadi bebas dicoba. Tombol **Reset data** di atas halaman mengembalikannya ke awal.

Coba ini: masuk sebagai Admin, klik **Update** pada sebuah order dan mundurkan tanggal tibanya. Lalu masuk sebagai Owner untuk melihat order itu muncul di "Needs your attention".

| Admin | Owner |
| --- | --- |
| ![Portal Admin](docs/portal-admin.jpg) | ![Portal Owner](docs/portal-owner.jpg) |

![Portal Client](docs/portal-client.jpg)

## Fitur utama

- **Website publik**: produk menurut bentuk briket, gambaran muatan kontainer, galeri, artikel, dan formulir permintaan harga lima langkah.
- **Client**: posisi order dalam 10 tahap, perkiraan tiba, riwayat, dan dokumen ekspor miliknya sendiri.
- **Admin**: mengubah permintaan harga menjadi order, memperbarui tahap, mengunggah PDF, mencatat kendala, dan mengelola konten website.
- **Owner**: ringkasan bisnis, order yang perlu perhatian, dan ekspor CSV.
- **Risiko otomatis**: order menjadi kuning atau merah berdasarkan mundurnya tanggal tiba, kendala terbuka, dan tanda terlambat.
- **Hak akses berlapis** (versi penuh): peran diperiksa di rute, halaman, server action, dan unduhan dokumen.

## Teknologi

Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Prisma 5, NextAuth v4.

## Dua versi dari satu kode

| | Versi penuh | Demo GitHub Pages |
| --- | --- | --- |
| Data | SQLite lewat Prisma | Browser pengunjung (localStorage) |
| Login | NextAuth, bcrypt, sesi JWT | Simulasi di browser |
| Tampilan | `components/` | `components/` yang sama |

GitHub Pages hanya menyajikan berkas statis. Karena itu `npm run build:demo` memakai komponen asli dan mengganti lapisan servernya dengan berkas di `demo/`. Setiap push ke `main` membangun dan menerbitkan demo secara otomatis. Kontak dan dokumen legal perusahaan disamarkan di repo dan demo; nilai aslinya diisi lewat `.env`.

## Menjalankan di komputer lokal

Prasyarat: Node.js 20.9 atau lebih baru.

```bash
npm install
cp .env.example .env          # lalu isi NEXTAUTH_SECRET (lihat di bawah)
npx prisma migrate dev        # membuat/memperbarui database
npm run db:seed               # data demo (MENGHAPUS semua data yang ada)
npm run dev                   # buka http://localhost:3000
```

Buat secret: `openssl rand -base64 32` (atau `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`).

Untuk menampilkan tombol akun demo di halaman login, set `NEXT_PUBLIC_DEMO_MODE="true"` di `.env`. Jangan aktifkan di produksi.

## Perintah

| Perintah | Fungsi |
| --- | --- |
| `npm run dev` | Server pengembangan |
| `npm run build` / `npm start` | Build dan jalankan produksi |
| `npm run build:demo` | Build demo statis untuk GitHub Pages |
| `npm run typecheck` | Pemeriksaan TypeScript |
| `npm test` | Unit test aturan bisnis (node:test) |
| `npm run db:migrate` | Membuat migrasi baru saat skema berubah |
| `npm run db:deploy` | Menerapkan migrasi di server (produksi) |
| `npm run db:seed` | Mengisi data demo (ditolak bila `NODE_ENV=production`) |

## Struktur

```text
app/                 halaman (publik, /admin, /owner, /client, /account), server actions, API
components/          komponen UI per area (public, admin, owner, client, portal)
lib/                 auth, prisma, aturan bisnis (lib/domain), keamanan, format, dokumen privat
prisma/              skema, migrasi, seed
demo/                pengganti lapisan server untuk demo statis
scripts/             skrip build demo
storage/             file privat (dokumen order, media) — tidak di-commit
```

## Catatan keamanan

- `.env`, database, `storage/`, `.next/`, dan `node_modules/` tidak boleh di-commit atau dibagikan dalam zip.
- Akun importir baru mendapat password sementara yang wajib diganti saat login pertama.
- Dokumen order disimpan privat dan hanya bisa diunduh lewat endpoint yang memeriksa hak akses.
