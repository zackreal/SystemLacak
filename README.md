# Bumi Charcoal — Website & Sistem Tracking Ekspor

Website B2B PT Bumi Perkasa Nanjaya (Bumi Charcoal) dan portal pelacakan order ekspor untuk tiga peran: **Client** (importir), **Admin** (tim operasional), dan **Owner** (direksi).

Stack: Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Prisma 5, NextAuth v4.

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
storage/             file privat (dokumen order, media) — tidak di-commit
```

## Catatan keamanan

- `.env`, database, `storage/`, `.next/`, dan `node_modules/` tidak boleh di-commit atau dibagikan dalam zip.
- Akun importir baru mendapat password sementara yang wajib diganti saat login pertama.
- Dokumen order disimpan privat dan hanya bisa diunduh lewat endpoint yang memeriksa hak akses.

Rencana revisi lengkap ada di dokumen "Rencana Revisi Teknis Bumi Charcoal".
