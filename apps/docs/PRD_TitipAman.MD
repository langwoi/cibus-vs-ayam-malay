# PRD: TitipAman (nama sementara)

Versi 1.4 · 30 Desember 2026 · Untuk dikerjakan oleh Codex

## 0. Aturan untuk AI agent

1. Baca seluruh dokumen sebelum menulis kode.
2. Jangan mengarang kebutuhan. Jika ada yang tidak tertulis atau bertentangan, **berhenti dan tanyakan** ke pemilik proyek.
3. Hal di bagian 13 (Belum diputuskan) tidak boleh di-hardcode. Buat bisa dikonfigurasi, atau tanyakan dulu.
4. Fitur di bagian 12 (Draft) **tidak boleh dibangun**, termasuk tombol atau widget kosongnya.
5. Kerjakan per milestone (bagian 11). Selesaikan kriteria terima sebelum lanjut.
6. Acuan visual ada di `docs/design/`. Jika desain bertentangan dengan PRD soal fitur atau aturan, PRD yang berlaku.
7. UI berbahasa Indonesia. Kode, nama tabel, dan identifier berbahasa Inggris.

## 1. Ringkasan

Web rekber (rekening bersama): pihak ketiga yang menahan dana antara pembeli dan penjual yang saling belum percaya. Pembeli membayar ke rekening virtual, penjual mengirim lewat kurir, dana diteruskan setelah barang dikonfirmasi sesuai.

- Konteks: proyek lomba.
- Uang: **mode demo** dan **sandbox payment gateway** saja. Tidak ada uang asli.
- Bukan cakupan: COD/ketemu langsung, uang asli, aplikasi native.

## 2. Cakupan v1

- Daftar, masuk (email/no. HP + password, atau OTP WhatsApp), lupa password
- Dashboard pengguna
- Buat transaksi: unggah bukti chat dan foto barang, isi kontrak **manual**
- Undang pihak lawan dan persetujuan dua pihak
- Pembayaran (demo dan sandbox)
- Input resi manual, konfirmasi terima, cek barang
- Komplain, retur, refund, pencairan
- Panel admin dengan izin per fitur
- Audit log

## 3. Peran dan izin

### Pengguna

`accountType`: `BUYER`, `SELLER`, atau `BOTH`, dipilih saat daftar. Peran dalam satu transaksi ditentukan oleh posisinya (buyer/seller). Pembeli **maupun** penjual boleh memulai transaksi. Satu orang tidak boleh menjadi keduanya dalam transaksi yang sama. Penjual **tidak** perlu verifikasi KTP; jangan minta unggah atau nomor KTP.

### Admin

| Peran | Kemampuan |
|---|---|
| `SUPER_ADMIN` (tepat satu) | Semua fitur; mengangkat/mencabut admin cabang; menambah/menghapus izin admin cabang |
| `ADMIN` (cabang) | Hanya fitur yang diberikan super admin |
| `USER` | Fitur pengguna |

| Izin | Membuka |
|---|---|
| `USERS_VIEW` | Lihat daftar pengguna |
| `USERS_EDIT_ACCOUNT_TYPE` | Ubah pengguna menjadi pembeli/penjual/keduanya |
| `TRANSACTIONS_VIEW` | Lihat semua transaksi |
| `TRANSACTIONS_REVIEW` | Tangani antrean tinjauan |
| `DISPUTES_VIEW` | Lihat komplain dan buktinya (tanpa memutuskan) |
| `DISPUTES_DECIDE` | Putuskan komplain |
| `DISBURSEMENTS_VIEW` | Lihat pencairan dan refund (tanpa memproses) |
| `DISBURSEMENTS_PROCESS` | Proses pencairan dan refund |
| `AUDIT_VIEW` | Lihat audit log |

Aturan:
- Tidak ada pembagian data per wilayah. Admin cabang hanya melihat halaman dan data yang izinnya diberikan super admin.
- Izin `_VIEW` hanya membaca. Izin aksi (`_EDIT`, `_REVIEW`, `_DECIDE`, `_PROCESS`) sekaligus membuka tampilan yang diperlukan untuk aksi itu.
- Mengangkat admin dan mengatur izin **hanya** bisa dilakukan super admin. Izin ini tidak bisa didelegasikan.
- Admin cabang tidak bisa mengubah super admin atau admin lain.
- Izin dicek di server pada setiap aksi. Menyembunyikan menu saja tidak cukup.
- Admin tidak boleh menangani transaksi yang ia ikuti sendiri.
- Super admin pertama dibuat lewat seed script (daftarkan lewat API Better Auth agar password di-hash, lalu set `systemRole`), bukan lewat UI.
- Izin memakai tabel `AdminPermission` sendiri, bukan role statis plugin admin Better Auth.

## 4. Alur transaksi

**Ongkir terpisah dari dana rekber.** `price` hanya harga barang; ongkir tidak ditahan, tidak dicairkan, dan tidak termasuk refund rekber. Cara membayarnya belum diputuskan (bagian 13).

1. Pembuat memilih posisinya (pembeli/penjual), mengunggah bukti, dan mengisi kontrak.
2. Pembuat mengirim tautan undangan. Pihak lawan daftar/masuk, lalu menyetujui atau meminta perubahan.
3. Penjual mengisi rekening tujuan pencairan saat membuat/menyetujui.
4. Setelah dua pihak setuju, pembeli membayar ke rekening virtual.
5. Penjual mengirim barang dan mengisi kurir serta nomor resi.
6. Pembeli menandai barang diterima, lalu memeriksanya.
7. Pembeli mengonfirmasi sesuai, atau mengajukan komplain.
8. Admin memproses pencairan atau refund.

### State machine

| Dari | Ke | Pemicu |
|---|---|---|
| `DRAFT` | `AWAITING_AGREEMENT` | Pembuat mengirim undangan |
| `AWAITING_AGREEMENT` | `DRAFT` | Minta perubahan (semua persetujuan direset) |
| `AWAITING_AGREEMENT` | `AWAITING_PAYMENT` | Kedua pihak setuju |
| `AWAITING_PAYMENT` | `PAID_HELD` | Webhook pembayaran valid |
| `PAID_HELD` | `SHIPPED` | Penjual mengisi resi |
| `SHIPPED` | `DELIVERED` | Pembeli menandai diterima, atau admin setelah cek resi |
| `DELIVERED` | `COMPLETED` | Pembeli konfirmasi sesuai, atau admin setelah tinjauan |
| `DELIVERED` | `DISPUTED` | Pembeli mengajukan komplain |
| `DISPUTED` | `COMPLETED` | Komplain ditolak |
| `DISPUTED` | `RETURNING` | Komplain diterima, barang harus kembali |
| `DISPUTED` | `REFUND_PENDING` | Komplain diterima tanpa retur (mis. paket kosong) |
| `RETURNING` | `REFUND_PENDING` | Penjual konfirmasi retur diterima, atau admin |
| `RETURNING` | `COMPLETED` | Pembeli tidak mengirim retur, diputuskan admin |
| `SHIPPED` | `DISPUTED` | Pembeli melapor barang tidak sampai |
| `PAID_HELD` | `REFUND_PENDING` | Penjual lewat batas kirim dan pembeli membatalkan, atau dua pihak sepakat |
| `REFUND_PENDING` | `REFUNDED` | Admin menandai refund diproses |
| `DRAFT`, `AWAITING_AGREEMENT`, `AWAITING_PAYMENT` | `CANCELLED` | Salah satu pihak membatalkan |
| `AWAITING_AGREEMENT`, `AWAITING_PAYMENT` | `EXPIRED` | Lewat batas waktu |

Transisi di luar tabel ini harus ditolak.

## 5. Kebijakan waktu dan komplain

| Kejadian | Batas | Jika lewat |
|---|---|---|
| Persetujuan pihak lawan | 1×24 jam sejak undangan | `EXPIRED` |
| Pembayaran | 1×24 jam sejak disetujui | `EXPIRED` |
| Pengiriman | 2×24 jam sejak dibayar | Pembeli boleh membatalkan dengan refund penuh |
| Ditandai diterima | 7 hari sejak dikirim | Masuk antrean tinjauan admin |
| Cek barang / komplain | 2×24 jam sejak diterima | Masuk antrean tinjauan admin |
| Tanggapan penjual atas komplain | 1×24 jam | Admin memutuskan tanpa tanggapan |
| Keputusan admin | 2×24 jam sejak tanggapan atau batasnya | Ditandai terlambat |
| Kirim retur | 2×24 jam sejak keputusan | Admin memutuskan |

- **Dana tidak pernah cair atau direfund otomatis.** Antrean tinjauan berarti admin menghubungi kedua pihak, memeriksa resi dan bukti, lalu memutuskan.
- Komplain wajib menyertakan alasan, foto, dan video unboxing tanpa jeda. Untuk laporan barang tidak sampai, video tidak diwajibkan.
- Alasan yang diterima: barang tidak sesuai kontrak, rusak, tidak lengkap, palsu, salah kirim, atau tidak sampai. Berubah pikiran tidak diterima.
- Jika komplain diterima, ongkir retur ditanggung penjual. Di v1 penggantiannya dicatat manual oleh admin.
- Pembeli mengisi rekening tujuan refund sebelum refund diproses.
- Pembayaran yang masuk setelah `EXPIRED`/`CANCELLED` tidak mengubah status; masuk antrean tinjauan.
- Simpan batas waktu sebagai konfigurasi, waktu dalam UTC, tampilkan WIB.

## 6. Halaman

| Route | Isi |
|---|---|
| `/login`, `/register` | Sesuai mockup Masuk dan Daftar |
| `/verify` | Kode OTP WhatsApp |
| `/forgot-password` | Reset password via OTP WhatsApp |
| `/dashboard` | Dana ditahan, transaksi aktif, perlu keputusanmu, daftar transaksi |
| `/transactions` | Daftar dan filter status |
| `/transactions/new` | Stepper: Unggah bukti → Tinjau kontrak → Persetujuan → Bayar aman |
| `/invite/[token]` | Terima undangan |
| `/transactions/[id]` | Detail, aksi sesuai peran dan status, linimasa |
| `/transactions/[id]/dispute` | Komplain dan tanggapan |
| `/help` | Panduan statis |
| `/admin` | Antrean tinjauan dan ringkasan |
| `/admin/users`, `/admin/transactions`, `/admin/disputes`, `/admin/disbursements`, `/admin/audit` | Sesuai izin |
| `/admin/admins` | Khusus super admin |

Widget di mockup yang **disembunyikan** di v1: tarik chat otomatis, peringatan dini, asisten chat, notifikasi, petugas online, langkah periksa risiko, pelacakan kurir otomatis.

### Desain

- Ikuti gaya dashboard hal. 1–2 `Ayam malay.pdf` dan mockup Masuk/Daftar.
- Sidebar kiri, latar kotak-kotak halus, kartu bersudut bulat, stepper horizontal.
- Perkiraan warna dari gambar: biru `#0062D9`, navy `#14233F`, kuning `#FFD54F`, merah `#C63D2B`, biru muda `#EAF3FF`. Perkiraan font: Bricolage Grotesque (judul), Figtree (isi). Jika ada file desain asli, pakai nilai dari file itu.
- v1 mengerjakan **desktop**. Tampilan HP menunggu desain tersendiri; jangan mengarang layout HP.

## 7. Arsitektur

- Next.js (App Router, versi stabil terbaru), TypeScript. Next.js 16 memakai `proxy.ts` sebagai pengganti `middleware.ts`.
- **Prisma ORM 8** (`prisma@8`, `@prisma/orm-postgres@8`). Butuh Node.js 22.18+ atau 24.11+, TypeScript 5.9+.
  - API Prisma 8 **berbeda total** dari Prisma 7: tidak ada `PrismaClient`, `prisma generate`, atau `migrate dev`. Jangan menulis kode gaya Prisma 7.
  - Jalankan `npx prisma skills sync` dan ikuti dokumentasi Prisma 8 sebelum menulis query.
- Supabase: Postgres dan Storage.
- Autentikasi: **Better Auth**, terhubung langsung ke Postgres lewat `pg` (`database: new Pool(...)`). Jangan pakai Supabase Auth.
  - Jangan pakai `@better-auth/prisma-adapter`: versi 1.7.32 baru mendukung Prisma sampai 7.
  - Tabel auth tetap didefinisikan dan dimigrasi oleh Prisma 8. Jangan jalankan migrasi dari CLI Better Auth.
- Usulan pendukung: Tailwind CSS, Zod, Vitest, Playwright.

### Deploy (Vercel)

Kemungkinan besar Vercel.
- Cron paket Hobby hanya bisa sekali sehari, jadi tidak cukup untuk batas waktu. Cek batas waktu di server setiap kali transaksi dibuka atau diubah, ditambah job Supabase (`pg_cron` + `pg_net`) tiap 15 menit yang memanggil `/api/cron/deadlines` dengan `CRON_SECRET`.
- Unggahan (terutama video unboxing) langsung ke Supabase Storage lewat signed upload URL, tidak melewati function Vercel (batas body 4,5 MB).
- Set Node.js 24.x di pengaturan project.

### Koneksi database

```
DATABASE_URL=   # pooler transaction mode (port 6543), dipakai runtime
DIRECT_URL=     # koneksi direct/session (port 5432), dipakai Prisma CLI
```

- `prisma.config.ts` (untuk CLI) memakai `DIRECT_URL`.
- Runtime (`src/prisma/db.ts`): `postgres({ contract, url: process.env.DATABASE_URL })`. Better Auth memakai `Pool` dengan URL yang sama.
- Uji koneksi pooler port 6543 di M1. Jika bermasalah, pakai session pooler port 5432.

### Auth (Better Auth)

- Plugin `phoneNumber`. `User.id` dipakai sebagai id pengguna di semua tabel.
- Daftar: nama lengkap, no. WhatsApp, email, password (min. 8), accountType, centang syarat layanan. Nomor diverifikasi OTP sebelum boleh bertransaksi.
- Masuk: email + password, no. HP + password, atau OTP WhatsApp. Normalisasi nomor ke format `+62`.
- `signUpOnVerification` tidak diaktifkan: OTP tidak boleh membuat akun baru.
- `accountType` diisi saat daftar. `systemRole` **tidak boleh** menjadi input dari client (`input: false`).
- `sendOTP` dan `sendPasswordResetOTP` memanggil API **Fonnte paket gratis** langsung dari server.
  - Env: `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `FONNTE_TOKEN`.
  - Jika pengiriman gagal, tawarkan masuk dengan password.
  - Fonnte bukan API resmi WhatsApp: pakai nomor pengirim cadangan, hanya untuk lomba/demo.
- Pengembangan lokal boleh menampilkan OTP di console hanya saat `NODE_ENV=development`. Di luar itu OTP tidak boleh dicatat.
- Cadangan saat presentasi: akun demo masuk dengan password.
- Session dicek di server pada setiap aksi. `proxy.ts` hanya untuk redirect awal.

### Keamanan

- Semua query lewat server. Prisma **tidak** otomatis mengikuti RLS per pengguna, jadi cek kepemilikan dan izin di service layer.
- Aktifkan RLS tanpa policy publik pada semua tabel agar tidak terbuka lewat Data API.
- Bucket Storage privat. Karena tidak memakai Supabase Auth, izin dicek di server, lalu server membuat signed URL berumur pendek untuk unggah/unduh. Validasi tipe dan ukuran file.
- `service_role` key hanya di server.
- Perubahan status dilakukan dalam transaksi database dengan cek status lama (cegah dobel proses).
- Token undangan acak, disimpan sebagai hash, sekali pakai.
- Rate limit OTP, login, dan unggahan.

### Pembayaran

Buat interface `PaymentProvider` (`createVirtualAccount`, `getStatus`, `verifyWebhook`) dengan dua implementasi:
- `DemoProvider`: tombol simulasi bayar, diberi label **MODE DEMO**.
- `SandboxProvider`: gateway belum dipilih (bagian 13).

Pilih lewat env `PAYMENT_MODE=demo|sandbox`. Tombol simulasi tidak boleh ada di mode sandbox. Webhook wajib diverifikasi tanda tangannya, dicek nominalnya, dan idempoten. Screenshot bukti transfer tidak mengubah status. Pencairan dan refund di v1 adalah pencatatan simulasi oleh admin.

## 8. Kontrak Prisma 8 (`src/prisma/contract.prisma`)

```prisma
// use prisma-8


enum SystemRole {
  USER
  ADMIN
  SUPER_ADMIN
}

enum AccountType {
  BUYER
  SELLER
  BOTH
}

enum Permission {
  USERS_VIEW
  USERS_EDIT_ACCOUNT_TYPE
  TRANSACTIONS_VIEW
  TRANSACTIONS_REVIEW
  DISPUTES_VIEW
  DISPUTES_DECIDE
  DISBURSEMENTS_VIEW
  DISBURSEMENTS_PROCESS
  AUDIT_VIEW
}

enum TxStatus {
  DRAFT
  AWAITING_AGREEMENT
  AWAITING_PAYMENT
  PAID_HELD
  SHIPPED
  DELIVERED
  DISPUTED
  RETURNING
  REFUND_PENDING
  REFUNDED
  COMPLETED
  CANCELLED
  EXPIRED
}

enum EvidenceKind {
  CHAT_SCREENSHOT
  ITEM_PHOTO
  UNBOXING_VIDEO
  DISPUTE_PHOTO
}

enum PaymentStatus {
  PENDING
  PAID
  EXPIRED
  FAILED
}

enum ShipmentDirection {
  OUTBOUND
  RETURN
}

enum DisputeDecision {
  RELEASE_TO_SELLER
  REFUND_WITH_RETURN
  REFUND_WITHOUT_RETURN
}

enum DisbursementType {
  PAYOUT
  REFUND
}

enum DisbursementStatus {
  PENDING
  PROCESSED
}

model User {
  id                  String            @id
  name                String
  email               String            @unique
  emailVerified       Boolean           @default(false)
  image               String?
  phoneNumber         String?           @unique
  phoneNumberVerified Boolean?
  accountType         AccountType
  systemRole          SystemRole        @default(USER)
  createdAt           TimestamptzJsDate          @default(now())
  updatedAt           TimestamptzJsDate          @onCreate(now()) @onUpdate(now())
  sessions            Session[]
  accounts            Account[]
  permissions         AdminPermission[]
  bankAccounts        BankAccount[]
  purchases           Transaction[]     @relation("Buyer")
  sales               Transaction[]     @relation("Seller")

  @@map("user")
}

model Session {
  id        String   @id
  userId    String
  token     String   @unique
  expiresAt TimestamptzJsDate
  ipAddress String?
  userAgent String?
  createdAt TimestamptzJsDate @default(now())
  updatedAt TimestamptzJsDate @onCreate(now()) @onUpdate(now())
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId])

  @@map("session")
}

model Account {
  id                    String    @id
  userId                String
  accountId             String
  providerId            String
  accessToken           String?
  refreshToken          String?
  idToken               String?
  accessTokenExpiresAt  TimestamptzJsDate?
  refreshTokenExpiresAt TimestamptzJsDate?
  scope                 String?
  password              String?
  createdAt             TimestamptzJsDate  @default(now())
  updatedAt             TimestamptzJsDate  @onCreate(now()) @onUpdate(now())
  user                  User      @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId])

  @@map("account")
}

model Verification {
  id         String   @id
  identifier String
  value      String
  expiresAt  TimestamptzJsDate
  createdAt  TimestamptzJsDate @default(now())
  updatedAt  TimestamptzJsDate @onCreate(now()) @onUpdate(now())

  @@index([identifier])

  @@map("verification")
}

model AdminPermission {
  adminId    String
  permission Permission
  grantedAt  TimestamptzJsDate   @default(now())
  admin      User    @relation(fields: [adminId], references: [id], onDelete: Cascade)

  @@id([adminId, permission])
}

model BankAccount {
  id            Uuid         @id @onCreate(uuid())
  ownerId       String
  bankName      String
  accountNumber String
  holderName    String
  owner         User        @relation(fields: [ownerId], references: [id])
  disbursements Disbursement[]
}

model Transaction {
  id                Uuid         @id @onCreate(uuid())
  code              String         @unique
  status            TxStatus       @default(DRAFT)
  creatorId         String
  buyerId           String?
  sellerId          String?
  inviteTokenHash   String?        @unique
  itemName          String
  conditionNotes    String
  completeness      String
  price             BigInt
  feeAmount         BigInt         @default(0)
  buyerApprovedAt   TimestamptzJsDate?
  sellerApprovedAt  TimestamptzJsDate?
  agreementDeadline TimestamptzJsDate?
  paymentDeadline   TimestamptzJsDate?
  paidAt            TimestamptzJsDate?
  shipDeadline      TimestamptzJsDate?
  shippedAt         TimestamptzJsDate?
  deliveredAt       TimestamptzJsDate?
  inspectDeadline   TimestamptzJsDate?
  completedAt       TimestamptzJsDate?
  needsReviewAt     TimestamptzJsDate?
  createdAt         TimestamptzJsDate       @default(now())
  updatedAt         TimestamptzJsDate       @onCreate(now()) @onUpdate(now())
  buyer             User?       @relation("Buyer", fields: [buyerId], references: [id])
  seller            User?       @relation("Seller", fields: [sellerId], references: [id])
  evidences         Evidence[]
  payments          Payment[]
  shipments         Shipment[]
  dispute           Dispute?
  disbursements     Disbursement[]

  @@index([buyerId, status])
  @@index([sellerId, status])
}

model Evidence {
  id            Uuid       @id @onCreate(uuid())
  transactionId Uuid
  uploaderId    String
  kind          EvidenceKind
  storagePath   String
  createdAt     TimestamptzJsDate     @default(now())
  transaction   Transaction  @relation(fields: [transactionId], references: [id])
}

model Payment {
  id            Uuid        @id @onCreate(uuid())
  transactionId Uuid
  provider      String
  providerRef   String        @unique
  vaNumber      String
  amount        BigInt
  status        PaymentStatus @default(PENDING)
  paidAt        TimestamptzJsDate?
  transaction   Transaction   @relation(fields: [transactionId], references: [id])
}

model WebhookEvent {
  provider   String
  eventId    String
  receivedAt TimestamptzJsDate @default(now())

  @@id([provider, eventId])
}

model Shipment {
  id             Uuid            @id @onCreate(uuid())
  transactionId  Uuid
  direction      ShipmentDirection
  courier        String
  trackingNumber String
  createdAt      TimestamptzJsDate          @default(now())
  transaction    Transaction       @relation(fields: [transactionId], references: [id])

  @@unique([transactionId, direction])
}

model Dispute {
  id              Uuid           @id @onCreate(uuid())
  transactionId   Uuid           @unique
  openedById      String
  reason          String
  sellerResponse  String?
  respondDeadline TimestamptzJsDate
  decision        DisputeDecision?
  decisionNote    String?
  decidedById     String?
  decidedAt       TimestamptzJsDate?
  returnDeadline  TimestamptzJsDate?
  createdAt       TimestamptzJsDate         @default(now())
  transaction     Transaction      @relation(fields: [transactionId], references: [id])
}

model Disbursement {
  id            Uuid             @id @onCreate(uuid())
  transactionId Uuid
  type          DisbursementType
  amount        BigInt
  bankAccountId Uuid
  status        DisbursementStatus @default(PENDING)
  processedById String?
  processedAt   TimestamptzJsDate?
  transaction   Transaction        @relation(fields: [transactionId], references: [id])
  bankAccount   BankAccount        @relation(fields: [bankAccountId], references: [id])

  @@unique([transactionId, type])
}

model AuditLog {
  id         Uuid   @id @onCreate(uuid())
  actorId    String?
  action     String
  targetType String
  targetId   String
  metadata   Json?
  createdAt  TimestamptzJsDate @default(now())

  @@index([targetType, targetId])
}

capabilities {
  +postgres15
  +postgresDriver
}
```

Catatan:
- Setelah mengubah kontrak: `npx prisma contract emit`, lalu `npx prisma migration plan` dan `npx prisma db migrate`.
- Tambahkan lewat migrasi manual (`npx prisma migration new`): `CREATE UNIQUE INDEX one_super_admin ON "user" ("systemRole") WHERE "systemRole" = 'SUPER_ADMIN';`
- Perubahan status: update bersyarat pada status lama di dalam `db.transaction()`, lalu cek jumlah baris yang berubah.
- Nama kolom tabel `user`, `session`, `account`, `verification` harus cocok dengan skema Better Auth versi yang dipasang.
- `BigInt` (rupiah utuh) harus diubah ke string sebelum dikirim sebagai JSON.
- Pencairan dibuat saat `COMPLETED`; jika rekening belum ada, minta dulu.

## 9. Struktur kode

```
src/app/(auth) (user) (admin) api/webhooks/payment
src/server/services    # transaksi, komplain, izin
src/server/payments    # PaymentProvider
src/lib                # prisma, auth, storage, validasi
src/app/api/auth/[...all]  # handler Better Auth
src/prisma/            # contract.prisma, db.ts
migrations/            # migrasi
scripts/seed.ts        # super admin pertama
docs/design/           # mockup
```

Logika status hanya boleh ada di `src/server/services`.

## 10. Kebutuhan non-fungsional

- Semua aksi uang dan admin tercatat di `AuditLog`.
- Setiap halaman punya keadaan loading, kosong, dan error.
- Label form dan navigasi keyboard berfungsi.
- Tampilkan peringatan: jangan transfer langsung ke penjual, jangan bagikan OTP/PIN.

## 11. Milestone dan kriteria terima

| M | Isi | Selesai jika |
|---|---|---|
| 1 | Setup, skema, seed | Migrasi berjalan; hanya satu super admin bisa ada |
| 2 | Auth dan profil | Daftar, masuk dengan tiga cara, reset password |
| 3 | Buat transaksi dan persetujuan | Dua akun bisa menyepakati satu kontrak |
| 4 | Pembayaran | Demo dan sandbox mengubah status; webhook ganda tidak dobel |
| 5 | Kirim, terima, selesai | Alur sukses sampai pencairan tercatat |
| 6 | Komplain dan refund | Ketiga keputusan komplain berjalan |
| 7 | Admin dan izin | Admin tanpa izin ditolak server |
| 8 | Poles dan uji | Uji end-to-end alur sukses dan komplain lulus |

Uji wajib: transisi ilegal ditolak, pengguna lain tidak bisa membuka transaksi, batas waktu berjalan, tidak ada pencairan otomatis.

## 12. Draft (jangan dibangun)

| Fitur | Ide |
|---|---|
| Baca screenshot chat | AI menyusun draf kontrak |
| Cek rekening/no. HP | Cocokkan dengan laporan penipuan |
| Deteksi foto curian | Skor kemiripan foto |
| Pelacakan resi | API kurir |
| Asisten chatbot | Bantuan status dan komplain |
| Chat petugas dan notifikasi | In-app, email, atau WhatsApp |

## 13. Belum diputuskan (tanyakan, jangan asumsikan)

1. Nama final.
2. Biaya layanan: besar dan siapa yang membayar. Sementara `feeAmount = 0` dan tidak ditampilkan.
3. Cara membayar ongkir di luar dana rekber. (M3)
4. Gateway sandbox: Midtrans, Xendit, atau lainnya. M4 boleh mulai dengan `DemoProvider`.
5. Deadline lomba.
