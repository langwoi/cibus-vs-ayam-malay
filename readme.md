# Smart Escrow

Agen rekber otomatis dan anti-scam untuk transaksi informal lewat WhatsApp, Instagram, dan Facebook Marketplace. Pembeli dan penjual mengunci kesepakatan di satu workspace, sementara AI bekerja di latar belakang untuk mengekstrak kesepakatan, mengaudit risiko penipuan, dan memantau pengiriman. Dana ditahan di escrow dan hanya dicairkan sesuai konfirmasi pembeli atau keputusan peninjau sengketa.

> Status: dalam pengembangan (tahap awal). Lihat bagian [Roadmap](#roadmap).

---

## Masalah yang diselesaikan

Jual beli perorangan di luar marketplace (elektronik bekas, thrift, barang hobi) rentan terhadap:

- scam rekening dan nomor HP penipu
- bukti transfer editan
- foto barang curian
- barang tidak sesuai janji di chat

Menumpang checkout marketplace lain sebagai rekber darurat juga merepotkan.

## Fitur utama

| Fitur | Deskripsi |
|---|---|
| Ekstraksi kesepakatan | Unggah screenshot chat dan foto barang. AI mengubahnya menjadi kontrak digital (harga, kondisi, rekening/HP penjual). |
| Audit risiko scam | Cek riwayat rekening/HP, keaslian foto (duplikat, metadata, editan), dan keaslian bukti transfer. |
| Escrow | Virtual Account penahan dana lewat payment gateway. |
| Pelacakan kurir | Pemantauan status resi berkala lewat API ekspedisi. |
| Penanganan sengketa | Perbandingan video unboxing dengan kontrak sebagai rekomendasi untuk peninjau. |

## Prinsip human-in-the-loop

1. **Peringatan dini.** Jika rekening atau foto terindikasi scam, agen menahan pembuatan link pembayaran dan meminta konfirmasi pengguna.
2. **Uang tidak digerakkan oleh AI.** Pencairan ke penjual hanya terjadi setelah pembeli menekan **Konfirmasi Barang Sesuai**. Refund hanya terjadi setelah sengketa disetujui manusia. Tool pencairan dan refund tidak didaftarkan ke agen.

## Alur transaksi

```mermaid
flowchart TD
    A([Mulai]) --> B[/Unggah chat WA + foto/]
    B --> C[Ekstraksi kesepakatan]
    C --> D[Audit risiko scam]
    D --> E{Ada indikasi scam?}
    E -- Tidak --> F[Buat VA escrow]
    E -- Ya --> G[Tahan link pembayaran]
    G --> H{Pengguna lanjut?}
    H -- Ya --> F
    H -- Tidak --> I([Transaksi batal])
    F --> J[Pembeli bayar, dana ditahan]
    J --> K[Pantau resi pengiriman]
    K --> L[/Pembeli cek barang/]
    L --> M{Barang sesuai kontrak?}
    M -- Ya --> N[/Pembeli tekan Konfirmasi/]
    N --> O[Dana cair ke penjual]
    O --> P([Selesai])
    M -- Tidak --> Q[Agen bandingkan bukti]
    Q --> R{Sengketa valid?}
    R -- Ya --> S[Refund ke pembeli]
    R -- Tidak --> O
    S --> T([Selesai])
```

## Tech stack

| Lapisan | Teknologi |
|---|---|
| Frontend & web server | Next.js (App Router, JavaScript), Tailwind CSS, TanStack Query |
| Backend & BaaS | Supabase (Auth OTP, Edge Functions, Realtime, Row Level Security) |
| Layanan computer vision | FastAPI (Python), OpenCV, `imagehash` |
| Database | PostgreSQL + `pgvector` (via Supabase) |
| Penjadwalan & background job | Supabase Cron (`pg_cron` + `pg_net`) / Database Webhooks / Edge Functions |
| Penyimpanan file | Supabase Storage (bucket privat + signed URL) |
| AI | Belum kepikiran pakai apa |
| Pembayaran | Payment gateway dengan Virtual Account |
| Monorepo | pnpm workspace |

## Struktur proyek

```
smart-escrow/
├── apps/
│   ├── web/            # Next.js App Router (UI, Server Actions, Route Handlers/webhook)
│   └── comvis-ai/      # FastAPI (forensik gambar, OCR bukti transfer, pembanding video)
├── supabase/
│   ├── migrations/     # Skema SQL, pgvector, RLS policy, ledger append-only
│   ├── functions/      # Edge Functions (orkestrasi agen AI, audit risiko, cek resi)
│   ├── seed.sql        # Data awal untuk development
│   └── config.toml     # Konfigurasi Supabase lokal
├── packages/
│   └── api-client/     # Wrapper Supabase client & pemanggil service comvis-ai
├── docs/
├── pnpm-workspace.yaml
└── README.md
```

## Prasyarat

Pastikan terpasang di komputer Anda:

| Tool | Versi | Cek dengan |
|---|---|---|
| Node.js | 22 atau lebih baru | `node -v` |
| pnpm | 10 atau lebih baru | `pnpm -v` |
| Python | 3.11 atau lebih baru | `python --version` |
| Supabase CLI | terbaru | `supabase --version` |
| Docker Desktop | terbaru (untuk Supabase lokal) | `docker --version` |

> Jika tidak menjalankan Supabase secara lokal via Docker, Anda bisa langsung menghubungkan proyek ke project Supabase cloud memakai `supabase link`.

## Memulai (setup lokal)

### 1. Clone dan install dependensi JavaScript

```bash
git clone <url-repo>
cd smart-escrow
pnpm install
```

### 2. Jalankan backend lokal (Supabase)

Pastikan Docker Desktop sudah berjalan, lalu jalankan dari root repo:

```bash
supabase start
supabase db reset
```

Setelah selesai, simpan nilai `API URL`, `anon key`, dan `service_role key` yang tampil di terminal untuk file `.env.local` di Next.js.

*(Opsional jika memakai Supabase cloud: jalankan `supabase login`, `supabase link --project-ref <ref>`, lalu `supabase db push`.)*

### 3. Siapkan frontend & server (`apps/web`)

Buat `apps/web/.env.local` (bisa salin dari `.env.example`):

```env
NEXT_PUBLIC_SUPABASE_URL=[http://127.0.0.1:54321](http://127.0.0.1:54321)
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon-key-dari-supabase-start>
SUPABASE_SERVICE_ROLE_KEY=<service-role-key-hanya-server>
COMVIS_API_URL=http://localhost:8001
COMVIS_API_KEY=<shared-secret-internal>
```

> **Penting:** Jangan pernah memberi prefix `NEXT_PUBLIC_` pada `SUPABASE_SERVICE_ROLE_KEY` atau API key payment gateway.

### 4. Siapkan layanan computer vision (`apps/comvis-ai`)

```bash
cd apps/comvis-ai
python -m venv .venv
# Windows PowerShell
.\.venv\Scripts\Activate.ps1
# macOS/Linux
# source .venv/bin/activate
pip install -r requirements.txt
```

## Menjalankan aplikasi

Buka terminal terpisah untuk tiap layanan, dari root repo:

| Layanan | Perintah | Alamat |
|---|---|---|
| Supabase lokal (DB, Auth, Storage, Realtime) | `supabase start` | http://127.0.0.1:54321 |
| Supabase Studio | *(ikut jalan bersama `supabase start`)* | http://127.0.0.1:54323 |
| Edge Functions (opsional) | `supabase functions serve` | http://127.0.0.1:54321/functions/v1 |
| Frontend & API (`web`) | `cd apps/web && pnpm dev` | http://localhost:3000 |
| Computer vision (`comvis-ai`) | `cd apps/comvis-ai && uvicorn app.main:app --reload --port 8001` | http://localhost:8001/health |

Cek koneksi: buka halaman awal Next.js dan pastikan status menampilkan koneksi Supabase dan `comvis-ai` dalam kondisi `ok` (melalui Route Handler `GET /api/health`).

> Catatan Windows: jalankan Docker Desktop dengan backend WSL2 agar `supabase start` dan `supabase functions serve` berjalan lancar.

## Menggunakan Supabase & API client di Next.js

Operasi data standar (CRUD yang dilindungi RLS dan langganan Realtime) langsung memakai helper Supabase (`@supabase/ssr`), sedangkan pemanggilan ke `comvis-ai`, payment gateway, dan operasi istimewa dijalankan dari sisi server (Route Handler / Server Action / Edge Function):

```js
// apps/web/src/lib/supabase/client.js (Client Component)
import { createBrowserClient } from "@supabase/ssr";

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}
```

```js
// apps/web/src/app/api/audit/route.js (Server-side ke FastAPI comvis-ai)
export async function POST(request) {
  const payload = await request.json();
  const res = await fetch(`${process.env.COMVIS_API_URL}/audit`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-API-Key": process.env.COMVIS_API_KEY,
    },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  return Response.json(data, { status: res.status });
}
```

Semua error dari API internal (`@escrow/api-client`) dilempar sebagai `ApiError` yang membawa `status` dan `data`.

## Aturan penting untuk kontributor

- **Jangan menaruh logika pencairan atau refund dana di tool agen.** Eksekusi uang hanya boleh dipicu aksi pengguna terautentikasi atau persetujuan peninjau lewat Server Action / Route Handler / Edge Function dan diverifikasi ulang oleh policy/RPC di PostgreSQL.
- **Wajib aktifkan Row Level Security (RLS)** di setiap tabel publik Supabase. Jangan mengekspos `SUPABASE_SERVICE_ROLE_KEY` ke kode client.
- **Status pembayaran bersumber dari webhook payment gateway** (dengan verifikasi signature di Route Handler atau Edge Function), bukan dari frontend.
- **Pergerakan dana dicatat di ledger append-only.** Cabut izin `UPDATE` dan `DELETE` (atau kunci lewat trigger PostgreSQL) pada tabel ledger.
- Semua panggilan ke payment gateway memakai idempotency key.
- Jangan commit file `.env`, `.env.local`, API key, `service_role` key, atau bobot model. Hanya `.env.example` yang di-commit.

## Alur kerja Git tim

1. Jangan commit langsung ke `main`. Buat branch dari `main`:
   - `feat/nama-fitur`
   - `fix/nama-bug`
   - `docs/nama-dokumen`
2. Tulis pesan commit singkat dan jelas, misalnya `feat(deals): tambah migrasi RLS dan server action buat deal`.
3. Buka Pull Request ke `main`, minta minimal satu reviewer.
4. Pastikan aplikasi tetap berjalan dan tes lolos sebelum merge.

## Roadmap

### Front End (Next.js)
- [ ] Setup Next.js App Router, Tailwind, TanStack Query, dan komponen UI dasar (mobile-first)
- [ ] Koneksi `@escrow/api-client`, Supabase SSR client (`@supabase/ssr`), dan endpoint health check
- [ ] Autentikasi: login OTP via Supabase Auth, manajemen sesi, proteksi route via middleware
- [ ] Modul Deal: daftar, form buat deal, detail dengan timeline status, link undangan WhatsApp
- [ ] Unggah screenshot dan foto ke Supabase Storage (signed upload URL), lalu halaman koreksi hasil ekstraksi AI
- [ ] Laporan risiko dan dialog peringatan dini (lanjut atau batal)
- [ ] Halaman pembayaran (VA, hitung mundur) dan timeline kurir
- [ ] Tombol Konfirmasi Barang Sesuai (dialog dua langkah)
- [ ] Unggah video unboxing dan form komplain
- [ ] Realtime status transaksi dan notifikasi (Supabase Realtime)
- [ ] Panel peninjau sengketa
- [ ] PWA, tes (Vitest, Playwright), dan optimasi performa

### Back End (Supabase & Next.js Server)
- [] Struktur monorepo (`web`, `comvis-ai`, `supabase`) dan pnpm workspace
- [ ] Setup Supabase (PostgreSQL + `pgvector`, Storage, Auth) dan migrasi awal
- [ ] Autentikasi: Phone OTP lewat Supabase Auth + profil dan role (`buyer`, `seller`, `reviewer`)
- [ ] Modul Deal: skema tabel, RLS policy, state machine (trigger/constraint), Server Actions/Route Handlers
- [ ] Penyimpanan file: bucket privat Supabase Storage + signed URL untuk screenshot, foto, dan video
- [ ] Agen AI: ekstraksi kesepakatan dari screenshot chat (tool calling lewat Edge Function / Route Handler)
- [ ] Audit risiko: reputasi rekening/HP dan integrasi ke `comvis-ai` (foto duplikat, EXIF, ELA)
- [ ] Integrasi payment gateway: VA escrow dan webhook terverifikasi (sandbox)
- [ ] Ledger append-only dan idempotency key untuk pergerakan dana
- [ ] Pelacakan resi lewat API ekspedisi (scheduled Edge Function / `pg_cron`)
- [ ] Alur sengketa: pencairan dan refund hanya lewat aksi pengguna atau persetujuan peninjau
- [ ] Realtime (Supabase Realtime channels) dan notifikasi
- [ ] Tes otomatis (Vitest / pgTAP untuk RLS & guard agar tool agen tidak bisa memanggil pencairan dana)

### AI / Computer Vision
- [ ] Setup layanan FastAPI `comvis-ai` dan endpoint `/health`
- [ ] Deteksi foto duplikat: pHash dan CLIP embedding (`pgvector`)
- [ ] Analisis EXIF dan ELA untuk deteksi editan
- [ ] OCR bukti transfer dan validasi konsistensi format
- [ ] Reverse image search lewat API pihak ketiga
- [ ] Kontrak API ke backend (Next.js / Edge Function): respons `{ "score": 0.82, "signals": [...] }`
- [ ] Perbandingan video unboxing dengan kontrak (rekomendasi untuk peninjau)
- [ ] Evaluasi akurasi dengan data nyata dan penyesuaian ambang batas skor

## Tim

| Nama | Peran |
|---|---|
| Galang | FullStack Developer, Computer Vision/AI |
| Noval | Fullstack Developer |
| Afan | Front End Developer |
| Aqila | Proposal, Poster, dan UI/UX Design |

## Lisensi

_Tentukan lisensi proyek sebelum repo dibuat publik._
