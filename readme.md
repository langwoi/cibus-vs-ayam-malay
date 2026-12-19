# Smart Escrow

Agen rekber otomatis dan anti-scam untuk transaksi informal lewat WhatsApp, Instagram, dan Facebook Marketplace. Pembeli dan penjual mengunci kesepakatan di satu workspace, sementara AI bekerja di latar belakang untuk mengekstrak kesepakatan, mengaudit risiko penipuan, dan memantau pengiriman. Dana ditahan di escrow dan **Noval Septa Pendaki**.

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
| Frontend | React + Vite (JavaScript), TanStack Query, React Router |
| Backend | Laravel 13 (PHP 8.3 atau lebih baru, disarankan 8.4) |
| Layanan computer vision | FastAPI (Python), OpenCV, imagehash |
| Database | PostgreSQL + pgvector |
| Queue dan cache | Redis |
| Penyimpanan file | S3-compatible (MinIO untuk development) |
| AI | Belum Kepikiran Pake apa |
| Pembayaran | Payment gateway dengan Virtual Account |
| Monorepo | pnpm workspace |

## Struktur proyek

```
smart-escrow/
├── apps/
│   ├── api/          # Laravel (backend, state machine, escrow, agen)
│   ├── web/          # React + Vite (frontend)
│   └── comvis-ai/    # FastAPI (forensik gambar, OCR bukti transfer)
├── packages/
│   └── api-client/   # wrapper fetch untuk memanggil API dari React
├── infra/
│   └── compose.yml   # Postgres, Redis, MinIO untuk development
├── docs/
├── pnpm-workspace.yaml
└── README.md
```

## Prasyarat

Pastikan terpasang di komputer Anda:

| Tool | Versi | Cek dengan |
|---|---|---|
| PHP | 8.3 atau lebih baru | `php -v` |
| Composer | 2.x | `composer -V` |
| Node.js | 22 atau lebih baru | `node -v` |
| pnpm | 10 atau lebih baru | `pnpm -v` |
| Python | 3.11 atau lebih baru | `python --version` |
| Docker Desktop | terbaru | `docker --version` |

Ekstensi PHP yang harus aktif di `php.ini`: `pdo_pgsql`, `pgsql`, `gd`, `intl`, `fileinfo`, `mbstring`. Cek dengan `php -m`.

## Memulai (setup lokal)

### 1. Clone dan install dependensi JavaScript

```bash
git clone <url-repo>
cd smart-escrow
pnpm install
```

### 2. Jalankan infrastruktur (Postgres, Redis, MinIO)

```bash
docker compose -f infra/compose.yml up -d
```

### 3. Siapkan backend (`apps/api`)

```bash
cd apps/api
composer install
cp .env.example .env
php artisan key:generate
```

Pastikan bagian database di `apps/api/.env` seperti ini:

```
DB_CONNECTION=pgsql
DB_HOST=127.0.0.1
DB_PORT=5432
DB_DATABASE=escrow
DB_USERNAME=escrow
DB_PASSWORD=secret
REDIS_CLIENT=predis
```

Lalu jalankan migrasi:

```bash
php artisan migrate
```

### 4. Siapkan frontend (`apps/web`)

Buat `apps/web/.env`:

```
VITE_API_URL=http://localhost:8000/api
```

### 5. Siapkan layanan computer vision (`apps/comvis-ai`)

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
| Backend | `cd apps/api && php artisan serve` | http://localhost:8000 |
| Queue worker | `cd apps/api && php artisan queue:work` | - |
| Frontend | `cd apps/web && pnpm dev` | http://localhost:5173 |
| Computer vision | `cd apps/comvis-ai && uvicorn app.main:app --reload --port 8001` | http://localhost:8001/health |
| MinIO console | - | http://localhost:9001 |

Cek koneksi: halaman frontend menampilkan `API: ok` jika React berhasil memanggil `GET /api/health` di Laravel.

> Catatan Windows: Laravel Horizon membutuhkan ekstensi `pcntl` dan `posix` yang tidak tersedia di Windows. Selama development di Windows gunakan `php artisan queue:work`. Horizon dipasang saat pindah ke Docker atau WSL2.

## Menggunakan API client di React

Semua pemanggilan ke Laravel lewat paket `@escrow/api-client`:

```js
// apps/web/src/lib/api.js
import { createApiClient } from "@escrow/api-client";

export const api = createApiClient({
  baseUrl: import.meta.env.VITE_API_URL ?? "http://localhost:8000/api",
  getToken: () => localStorage.getItem("token"),
});
```

```js
const deals = await api.get("/deals");
const deal = await api.post("/deals", { title: "iPhone bekas" });
```

Error dari server dilempar sebagai `ApiError` yang membawa `status` dan `data`.

## Aturan penting untuk kontributor

- **Jangan menaruh logika pencairan atau refund dana di tool agen.** Eksekusi uang hanya boleh dipicu aksi pengguna terautentikasi atau persetujuan peninjau, dan dicek lagi oleh policy di sisi server.
- **Status pembayaran bersumber dari webhook payment gateway**, bukan dari frontend.
- **Pergerakan dana dicatat di ledger append-only.** Jangan meng-update atau menghapus baris ledger.
- Semua panggilan ke payment gateway memakai idempotency key.
- Jangan commit file `.env`, API key, atau bobot model. Hanya `.env.example` yang di-commit.

## Alur kerja Git tim

1. Jangan commit langsung ke `main`. Buat branch dari `main`:
   - `feat/nama-fitur`
   - `fix/nama-bug`
   - `docs/nama-dokumen`
2. Tulis pesan commit singkat dan jelas, misalnya `feat(deals): tambah endpoint buat deal`.
3. Buka Pull Request ke `main`, minta minimal satu reviewer.
4. Pastikan aplikasi tetap berjalan dan tes lolos sebelum merge.

## Roadmap
## Front End
- [x] Paket `api-client` dan koneksi ke Laravel
- [ ] Fondasi: React Router, TanStack Query, Tailwind, komponen UI dasar (mobile-first)
- [ ] Autentikasi: login OTP, simpan token, proteksi route
- [ ] Modul Deal: daftar, form buat deal, detail dengan timeline status, link undangan WhatsApp
- [ ] Unggah screenshot dan foto, lalu halaman koreksi hasil ekstraksi AI
- [ ] Laporan risiko dan dialog peringatan dini (lanjut atau batal)
- [ ] Halaman pembayaran (VA, hitung mundur) dan timeline kurir
- [ ] Tombol Konfirmasi Barang Sesuai (dialog dua langkah)
- [ ] Unggah video unboxing dan form komplain
- [ ] Realtime status transaksi dan notifikasi
- [ ] Panel peninjau sengketa
- [ ] PWA, tes (Vitest, Playwright), dan optimasi performa
## BackEnd Developper
- [x] Struktur monorepo (`api`, `web`, `comvis-ai`) dan pnpm workspace
- [ ] Koneksi Laravel ke Postgres, Redis, dan MinIO (Docker compose)
- [ ] Autentikasi: OTP nomor HP + Sanctum
- [ ] Modul Deal: migrasi, model, state machine, endpoint `POST/GET /api/deals`
- [ ] Penyimpanan file: presigned URL untuk screenshot, foto, dan video
- [ ] Agen AI: ekstraksi kesepakatan dari screenshot chat (tool calling)
- [ ] Audit risiko: reputasi rekening/HP, foto duplikat, EXIF
- [ ] Integrasi payment gateway: VA escrow dan webhook (sandbox)
- [ ] Ledger append-only dan idempotency key untuk pergerakan dana
- [ ] Pelacakan resi lewat API ekspedisi (scheduler)
- [ ] Alur sengketa: pencairan dan refund hanya lewat aksi pengguna atau persetujuan peninjau
- [ ] Realtime (Reverb) dan notifikasi
- [ ] Tes otomatis (Pest), termasuk arch test agar tool agen tidak bisa memanggil pencairan dana
## AI/Computer Vision
- [ ] Setup layanan FastAPI `comvis-ai` dan endpoint `/health`
- [ ] Deteksi foto duplikat: pHash dan CLIP embedding (pgvector)
- [ ] Analisis EXIF dan ELA untuk deteksi editan
- [ ] OCR bukti transfer dan validasi konsistensi format
- [ ] Reverse image search lewat API pihak ketiga
- [ ] Kontrak API ke Laravel: respons `{ "score": 0.82, "signals": [...] }`
- [ ] Perbandingan video unboxing dengan kontrak (rekomendasi untuk peninjau)
- [ ] Evaluasi akurasi dengan data nyata dan penyesuaian ambang batas skor

## Tim

| Nama | Peran |
|---|---|
| Galang |Backend Developper,Computer Vision/AI |
| Noval| Fullstack Developper|
| Afan|FullStack Developper |
| Aqila| _Proposal Make And Poster create UI/UX Desgin|

## Lisensi

_Tentukan lisensi proyek sebelum repo dibuat publik._
