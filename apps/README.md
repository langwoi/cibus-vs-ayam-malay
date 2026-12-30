This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://github.com/vercel/next.js/tree/canary/packages/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.js`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Prisma dan Supabase

Gunakan Node.js 24.11 atau yang lebih baru pada seri 24. Prisma CLI, Client, dan PostgreSQL driver adapter dipatok ke Prisma 7.10.1 agar versi CLI, runtime, dan Better Auth adapter tetap selaras. [Panduan upgrade Prisma 7](https://www.prisma.io/docs/guides/upgrade-prisma-orm/v7)

1. Buka **Connect** di proyek Supabase. Isi `DATABASE_URL` di `.env` dengan URI **Transaction pooler** (port `6543`) untuk query aplikasi dan `DIRECT_URL` dengan URI **Session pooler** (port `5432`) untuk Prisma CLI dan migrasi. Kalau `.env` belum ada, salin `.env.example`. [Panduan Supabase](https://supabase.com/docs/guides/database/prisma)
2. Ganti `[YOUR-PASSWORD]` pada kedua URI dengan password database. Gunakan percent-encoding jika password berisi karakter khusus URL. Untuk verifikasi TLS, sertakan parameter `sslmode=verify-full` dan `sslrootcert=./prisma/certs/supabase-root-2021.crt` pada kedua URI. Jalankan perintah dari root aplikasi agar path sertifikat relatif bisa ditemukan. Restart server Next.js jika sedang berjalan. [Panduan SSL Supabase](https://supabase.com/docs/guides/platform/ssl-enforcement)
3. Jalankan perintah berikut untuk mengetes koneksi.

   ```bash
   npm run db:check
   ```

4. Buat bucket privat `transaction-evidence` di Supabase Storage. Isi `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, dan `SUPABASE_STORAGE_BUCKET` di `.env` dari proyek Supabase. Kunci service role hanya dipakai di server; jangan beri awalan `NEXT_PUBLIC_` atau masukkan kuncinya ke Git.

Impor `getPrisma` dari `@/lib/prisma.mjs` di kode server Next.js. Skema ada di `prisma/schema.prisma`; jalankan `npm run db:generate` setelah mengubah model. `prisma.config.ts` memakai `DIRECT_URL` untuk migrasi dan Prisma Client runtime memakai `PrismaPg` dengan `DATABASE_URL`.

Dashboard dan detail `/dashboard/transaksi/[code]` membaca transaksi milik akun aktif dari Supabase PostgreSQL melalui Prisma. Draft milik pembuat dapat ditinjau dan disimpan melalui `/dashboard/tinjau/[code]`; perubahan kontrak tersimpan ke database. Foto barang opsional di form pembuatan draft dibatasi 5 MB (JPG, PNG, atau WebP), diunggah ke bucket privat, dan dicatat sebagai bukti transaksi. Konfirmasi barang diterima dan pembukaan sengketa juga memperbarui database. Aplikasi belum memproses pencairan dana atau mengunggah bukti khusus sengketa.

## Better Auth

Halaman `/register` dan `/login` memakai Better Auth melalui `/api/auth/*`. Better Auth memakai `@better-auth/prisma-adapter` dan Prisma Client 7.10.1. [Integrasi Better Auth dengan Prisma](https://better-auth.com/docs/adapters/prisma)

1. Di `.env`, gunakan `DATABASE_URL` Supabase yang sama. Isi `BETTER_AUTH_URL` dengan origin aplikasi, misalnya `http://localhost:3000` untuk lokal atau domain HTTPS saat deploy. Gunakan secret unik untuk setiap environment dengan `openssl rand -base64 32` bila `BETTER_AUTH_SECRET` belum diisi.
2. Jalankan `npm run auth:migrate` untuk menerapkan migrasi Prisma yang sudah ada lewat `DIRECT_URL`. Perintah ini menggunakan `prisma migrate deploy`, sehingga tidak memerlukan shadow database atau memeriksa tabel lama di luar skema aplikasi. Role PostgreSQL yang dipakai perlu izin membuat skema `better_auth` dan tabelnya. Pertahankan skema ini di luar daftar **Exposed schemas** pada Supabase Data API. [Supabase Data API](https://supabase.com/docs/guides/api/securing-your-api)
3. Jalankan `npm run dev`, lalu buka `/register` atau `/login`.

Pendaftaran meminta nama, nomor WhatsApp, email, kata sandi minimal 8 karakter, jenis akun pembeli/penjual/keduanya, dan persetujuan syarat layanan. Nomor diverifikasi sebelum profil aktif. Login tersedia dengan email/kata sandi, nomor WhatsApp/kata sandi, dan OTP WhatsApp. Jika pengiriman OTP gagal, pilih login dengan kata sandi.

Lupa kata sandi memakai OTP WhatsApp pada nomor yang sudah terverifikasi. Setelah meminta kode di `/forgot-password`, masukkan OTP dan kata sandi baru pada halaman yang sama.

Uji pengiriman Fonnte yang disimulasikan dengan `npm run test:otp`. Untuk uji integrasi autentikasi, siapkan database PostgreSQL lokal kosong khusus pengujian, terapkan migrasi, lalu jalankan `TEST_DATABASE_URL=postgresql://... npm run test:auth`. Nama database harus memuat `test` dan host harus lokal; uji ini membuat akun dummy serta memakai OTP development. Uji ini tidak membuktikan pengiriman WhatsApp nyata.

OTP demo gratis langsung tersedia lewat `npm run dev`. Pakai nomor uji `+6280000000000` dan kode `000000`, atau isi `DEV_TEST_PHONE` dan `DEV_TEST_OTP` untuk menggantinya. OTP demo hanya aktif di development. Better Auth memeriksa kedaluwarsa, jumlah percobaan dan pemakaian ulang.

Untuk mengirim OTP verifikasi dan reset kata sandi melalui Fonnte, set `OTP_MODE=fonnte` dan isi `FONNTE_TOKEN`. Nomor dinormalisasi ke `+62` sebelum dikirim.

Untuk seed super admin pertama tanpa form daftar, isi `ADMIN_EMAIL`, `ADMIN_NAME`, `ADMIN_PHONE`, dan `ADMIN_PASSWORD` di `.env`, lalu jalankan `npm run db:seed`. Skrip ini menulis akun Better Auth dan profil super admin secara transaksional ke database.

Untuk database baru, `npm run auth:migrate` menerapkan migrasi awal di `prisma/migrations`. Database Supabase yang sudah berisi skema lama memerlukan penyesuaian dan verifikasi skema sebelum migrasi awal dapat dicatat sebagai applied; jangan jalankan `prisma migrate resolve` sebelum memastikan skemanya sesuai. Skrip [reconcile-existing-schema.sql](scripts/reconcile-existing-schema.sql) mendokumentasikan penyesuaian satu kali untuk skema lama yang spesifik; jangan jalankan ulang pada database yang sudah diselaraskan atau pada database lain tanpa audit terlebih dahulu.

`prisma migrate deploy` tidak mendeteksi perubahan skema di luar riwayat migrasi. Untuk membuat migrasi baru, gunakan database pengembangan terpisah dan shadow database yang tidak berisi tabel lama proyek lain; tinjau SQL yang dihasilkan sebelum menerapkannya ke Supabase.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
