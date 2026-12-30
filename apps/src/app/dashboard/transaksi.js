'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  FileText,
  Flag,
  Info,
  Lock,
  Menu,
  Package,
  Truck,
  Wallet,
  X,
} from 'lucide-react';
import {
  confirmDeliveredTransaction,
  openTransactionDispute,
} from './actions';
import DashboardNavbar from '@/navbar/dashboard-navbar';

const DISPUTE_REASONS = [
  'Barang tidak sesuai janji di chat',
  'Barang rusak atau cacat fungsi',
  'Kelengkapan kurang (charger/dus/aksesoris)',
  'Barang yang diterima berbeda / palsu',
];

const STATUS_META = {
  DRAFT: { text: 'Draft', className: 'bg-[#F1F5F9] text-[#526378]' },
  AWAITING_AGREEMENT: {
    text: 'Menunggu persetujuan',
    className: 'bg-[#F1F5F9] text-[#526378]',
  },
  AWAITING_PAYMENT: {
    text: 'Menunggu pembayaran',
    className: 'bg-[#FFF1BC] text-[#6B5413]',
  },
  PAID_HELD: {
    text: 'Dana ditahan',
    className: 'bg-[#E5EFFB] text-[#28538A]',
  },
  SHIPPED: { text: 'Dikirim', className: 'bg-[#FFF1BC] text-[#6B5413]' },
  DELIVERED: {
    text: 'Barang diterima · menunggu konfirmasi',
    className: 'bg-[#FFF1BC] text-[#6B5413]',
  },
  DISPUTED: {
    text: 'Dalam sengketa',
    className: 'bg-[#FCE7E4] text-[#A8382B]',
  },
  RETURNING: {
    text: 'Barang dikembalikan',
    className: 'bg-[#FCE7E4] text-[#A8382B]',
  },
  REFUND_PENDING: {
    text: 'Menunggu pengembalian dana',
    className: 'bg-[#FCE7E4] text-[#A8382B]',
  },
  REFUNDED: {
    text: 'Dana dikembalikan',
    className: 'bg-[#E5F7EE] text-[#176A41]',
  },
  COMPLETED: {
    text: 'Selesai',
    className: 'bg-[#E5F7EE] text-[#176A41]',
  },
  CANCELLED: {
    text: 'Dibatalkan',
    className: 'bg-[#F1F5F9] text-[#526378]',
  },
  EXPIRED: {
    text: 'Kedaluwarsa',
    className: 'bg-[#F1F5F9] text-[#526378]',
  },
};

const TIMELINE_ICONS = {
  created: FileText,
  paid: Wallet,
  shipped: Truck,
  delivered: Package,
  dispute: AlertTriangle,
  completed: CheckCircle2,
};

const GRID_BG_STYLE = {
  backgroundColor: '#FFFFFF',
  backgroundImage:
    'linear-gradient(to right, #EDF2F7 1px, transparent 1px), linear-gradient(to bottom, #EDF2F7 1px, transparent 1px)',
  backgroundSize: '28px 28px',
};

const idrFormatter = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

function formatRupiah(amount) {
  return idrFormatter.format(BigInt(amount)).replace(/\s/g, '');
}

export default function DetailRekberPage({
  transaction,
  timeline,
  isBuyer,
  currentUser,
}) {
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [copiedVA, setCopiedVA] = useState(false);
  const [modal, setModal] = useState(null);
  const [disputeReason, setDisputeReason] = useState(DISPUTE_REASONS[0]);
  const [disputeNote, setDisputeNote] = useState('');
  const [actionError, setActionError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const statusPill = STATUS_META[transaction.status];
  const canRespond = isBuyer && transaction.status === 'DELIVERED';
  const sellerName = transaction.sellerName || 'Belum ada data penjual';

  function handleNavSelect(id) {
    if (id === 'beranda') router.push('/dashboard');
    if (id === 'transaksi') router.push('/dashboard/transaksi');
    if (id === 'buat') router.push('/dashboard?create=1');
  }

  useEffect(() => {
    if (!modal) return;
    function onKeyDown(e) {
      if (e.key === 'Escape') setModal(null);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [modal]);

  useEffect(() => {
    if (!copiedVA) return;
    const timer = setTimeout(() => setCopiedVA(false), 1800);
    return () => clearTimeout(timer);
  }, [copiedVA]);

  async function handleCopyVA() {
    if (!transaction.virtualAccount) return;
    const plain = transaction.virtualAccount.replace(/\s/g, '');
    try {
      await navigator.clipboard.writeText(plain);
      setCopiedVA(true);
    } catch {
      setCopiedVA(false);
    }
  }

  async function handleConfirmRelease() {
    setIsSaving(true);
    setActionError('');
    try {
      const result = await confirmDeliveredTransaction(transaction.id);
      if (!result.ok) {
        setActionError(result.error);
        return;
      }
      setModal(null);
      router.refresh();
    } finally {
      setIsSaving(false);
    }
  }

  async function handleSubmitDispute(e) {
    e.preventDefault();
    setIsSaving(true);
    setActionError('');
    try {
      const result = await openTransactionDispute({
        code: transaction.id,
        reason: disputeReason,
        note: disputeNote,
      });
      if (!result.ok) {
        setActionError(result.error);
        return;
      }
      setModal(null);
      router.refresh();
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="flex min-h-screen w-full overflow-x-hidden bg-white text-[#12233B] antialiased">
      <aside className="hidden border-r border-[#E6ECF3] lg:sticky lg:top-0 lg:block lg:h-screen lg:w-[236px] lg:shrink-0">
        <DashboardNavbar
          activeNav="transaksi"
          onSelect={handleNavSelect}
          currentUser={currentUser}
        />
      </aside>
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            onClick={() => setMobileMenuOpen(false)}
            className="absolute inset-0 bg-[#0F213A]/40"
            aria-hidden="true"
          />
          <aside className="relative z-10 h-full w-[264px] border-r border-[#E6ECF3]">
            <DashboardNavbar
              activeNav="transaksi"
              onSelect={handleNavSelect}
              onCloseMobile={() => setMobileMenuOpen(false)}
              currentUser={currentUser}
            />
          </aside>
        </div>
      )}
      <main
        style={GRID_BG_STYLE}
        className="min-w-0 flex-1 px-4 py-6 sm:px-7 lg:px-10 lg:py-8"
      >
        <div className="mx-auto max-w-[1120px] space-y-6">
        {/* Header */}
        <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Buka menu navigasi"
              className="mb-3 rounded-xl border border-[#DCE4EE] bg-white p-2 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <Link
              href="/dashboard"
              className="mb-3 inline-flex items-center gap-2 text-[13px] font-semibold text-[#0B60D5] hover:underline"
            >
              <ArrowLeft className="h-4 w-4" />
              Kembali ke dashboard
            </Link>
            <p className="text-[11px] font-bold tracking-[0.08em] text-[#64748B] uppercase tabular-nums">
              {transaction.id} · {isBuyer ? 'KAMU PEMBELI' : 'KAMU PENJUAL'}
            </p>
            <h1 className="mt-0.5 text-[28px] leading-tight font-extrabold tracking-[-0.03em] text-[#12233B] sm:text-[32px]">
              {transaction.title}
            </h1>
          </div>

          <span
            className={`inline-flex w-fit shrink-0 items-center rounded-full px-4 py-2 text-[12.5px] font-bold ${statusPill.className}`}
          >
            {statusPill.text}
          </span>
        </header>

        {/* Main 2-Column Layout */}
        <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[1.12fr_1fr]">
          {/* Left Column: Escrow Card + Courier Tracking */}
          <div className="space-y-5">
            {/* Escrow Summary Card */}
            <section className="grid grid-cols-1 gap-5 rounded-[26px] bg-[#133158] p-6 text-white sm:grid-cols-[1fr_218px] sm:items-center sm:p-7">
              <div>
                <span className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#FFD859]">
                  <Lock className="h-3.5 w-3.5 shrink-0" strokeWidth={2.2} />
                  {transaction.status === 'DISPUTED'
                    ? 'Dana dalam proses mediasi'
                    : transaction.status === 'COMPLETED'
                      ? 'Transaksi telah selesai'
                      : transaction.status === 'PAID_HELD' ||
                          transaction.status === 'SHIPPED' ||
                          transaction.status === 'DELIVERED'
                        ? 'Dana tercatat ditahan'
                        : 'Nominal kesepakatan'}
                </span>

                <p className="mt-2 text-[32px] leading-none font-extrabold tracking-[-0.03em] tabular-nums sm:text-[36px]">
                  {formatRupiah(transaction.amount)}
                </p>

                <p className="mt-3 max-w-[300px] text-[12.5px] leading-relaxed text-[#B9CAE0]">
                  {transaction.status === 'DISPUTED'
                    ? `Sengketa tercatat: ${transaction.disputeReason || 'menunggu detail'}.`
                    : transaction.status === 'COMPLETED'
                      ? 'Status selesai sudah tersimpan di database.'
                      : transaction.status === 'DELIVERED' && isBuyer
                        ? 'Barang sudah ditandai diterima. Konfirmasikan atau ajukan sengketa untuk memperbarui status.'
                        : 'Nominal dan status transaksi ini dimuat dari database.'}
                </p>
              </div>

              <div className="rounded-2xl border border-[#2A4C7A] bg-[#1B3D6A] p-4">
                <p className="text-[10.5px] font-bold tracking-[0.08em] text-[#9FB7D6] uppercase">
                  Rekening virtual
                </p>

                <div className="mt-1.5 flex items-center justify-between gap-2">
                  <p className="text-[14px] font-bold tracking-[0.02em] text-white tabular-nums">
                    {transaction.virtualAccount || 'Belum tersedia'}
                  </p>
                    {transaction.virtualAccount && (
                      <button
                        type="button"
                        onClick={handleCopyVA}
                        aria-label="Salin nomor rekening virtual"
                        className="rounded-lg p-1.5 text-[#CBD9EB] transition-colors hover:bg-[#274F85] hover:text-white"
                      >
                        {copiedVA ? (
                          <Check
                            className="h-4 w-4 text-[#FFD859]"
                            strokeWidth={2.4}
                          />
                        ) : (
                          <Copy className="h-4 w-4" strokeWidth={2} />
                        )}
                      </button>
                    )}
                </div>

                <p className="mt-2 text-[12px] text-[#B8C9DF]">
                    {transaction.paymentStatus
                      ? `Status pembayaran: ${transaction.paymentStatus}`
                      : 'Pembayaran belum tercatat'}
                    {' · '}Penjual: {sellerName}
                </p>
              </div>
            </section>

            {/* Courier Tracking Card */}
            <section className="rounded-[26px] border border-[#E2E8F0] bg-white p-6">
              <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-[18px] font-extrabold tracking-[-0.02em] text-[#12233B]">
                    Pelacakan kurir
                  </h2>
                  <p className="mt-0.5 text-[12.5px] text-[#68798E] tabular-nums">
                    {transaction.courier
                      ? `${transaction.courier} · Resi: ${transaction.receiptNumber}`
                      : 'Informasi pengiriman belum tersedia'}
                  </p>
                </div>

                {transaction.receiptNumber && (
                  <span className="rounded-full bg-[#F1F5FA] px-3 py-1.5 text-[11.5px] font-semibold text-[#526378] tabular-nums">
                    {transaction.receiptNumber}
                  </span>
                )}
              </div>

              <ol className="relative space-y-5">
                {timeline.map((step, index) => {
                  const Icon = TIMELINE_ICONS[step.id] || FileText;
                  const isLast = index === timeline.length - 1;
                  const isLatest = isLast;

                  return (
                    <li key={step.id} className="relative flex gap-3.5">
                      {!isLast && (
                        <span
                          aria-hidden="true"
                          className="absolute top-10 -bottom-5 left-[18px] w-[2px] bg-[#E2E8F0]"
                        />
                      )}

                      <div
                        className={`relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                          isLatest
                            ? 'bg-[#FFD859] text-[#12233B] ring-4 ring-[#FFF5CC]'
                            : 'bg-[#0B60D5] text-white'
                        }`}
                      >
                        <Icon className="h-[17px] w-[17px]" strokeWidth={2.1} />
                      </div>

                      <div className="flex min-w-0 flex-1 items-start justify-between gap-3 pt-0.5">
                        <div className="min-w-0">
                          <p className="text-[13.5px] font-bold text-[#12233B]">
                            {step.title}
                          </p>
                          <p className="mt-0.5 text-[12px] text-[#68798E]">
                            {step.subtitle}
                          </p>
                        </div>

                        <span className="shrink-0 text-[12px] font-medium text-[#64748B] tabular-nums">
                          {step.time}
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </section>
          </div>

          {/* Right Column: Agreement & Actions */}
          <section className="rounded-[26px] border-[1.5px] border-[#0B60D5] bg-white p-6">
            <div>
              <h2 className="text-[20px] font-extrabold tracking-[-0.02em] text-[#12233B]">
                Detail kesepakatan
              </h2>
              <p className="mt-1 text-[13px] text-[#64748B]">
                Informasi ini berasal dari transaksi yang tersimpan.
              </p>
            </div>

            <div className="mt-5 space-y-3">
              <div className="rounded-2xl border border-[#E2E8F0] bg-[#F9FBFD] p-4">
                <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-[#64748B]">
                  Kondisi barang
                </p>
                <p className="mt-1.5 whitespace-pre-wrap text-[13px] leading-relaxed text-[#12233B]">
                  {transaction.conditionNotes || 'Belum diisi.'}
                </p>
              </div>
              <div className="rounded-2xl border border-[#E2E8F0] bg-[#F9FBFD] p-4">
                <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-[#64748B]">
                  Kelengkapan
                </p>
                <p className="mt-1.5 whitespace-pre-wrap text-[13px] leading-relaxed text-[#12233B]">
                  {transaction.completeness || 'Belum diisi.'}
                </p>
              </div>
              <p className="text-[12px] text-[#64748B]">
                Bukti yang tercatat: {transaction.evidenceCount}
              </p>
            </div>

            {transaction.status === 'DRAFT' ? (
              <button
                type="button"
                onClick={() =>
                  router.push(
                    `/dashboard/tinjau/${encodeURIComponent(transaction.id)}`,
                  )
                }
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-[#0B60D5] px-5 py-3 text-[13.5px] font-bold text-white transition-colors hover:bg-[#0950B3]"
              >
                Tinjau dan edit draft
              </button>
            ) : canRespond ? (
              <div className="mt-5 space-y-2.5">
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => setModal('confirm')}
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-[#0B60D5] px-5 py-3 text-[13.5px] font-bold text-white transition-colors hover:bg-[#0950B3] disabled:opacity-60"
                >
                  <span>Konfirmasi Barang Sesuai</span>
                  <Check className="h-4 w-4" strokeWidth={2.6} />
                </button>

                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => setModal('dispute')}
                  className="flex w-full items-center justify-center gap-2 rounded-full border border-[#E59990] bg-white px-5 py-2.5 text-[13px] font-semibold text-[#B9382C] transition-colors hover:bg-[#FFF3F0] disabled:opacity-60"
                >
                  <span>Barang tidak sesuai? Ajukan sengketa</span>
                  <Flag className="h-3.5 w-3.5" strokeWidth={2.2} />
                </button>
              </div>
            ) : transaction.status === 'DISPUTED' ? (
              <div
                className="mt-5 flex items-start gap-3 rounded-2xl border border-[#F2C3BD] bg-[#FFF3F0] p-4 text-[#7A2A20]"
              >
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#DF4937]" />
                <div className="text-[13px] leading-snug">
                  <p className="font-bold">Sengketa tersimpan</p>
                  <p className="mt-0.5 opacity-90">
                    {transaction.disputeReason || 'Menunggu tindak lanjut.'}
                  </p>
                </div>
              </div>
            ) : transaction.status === 'COMPLETED' ? (
              <div className="mt-5 flex items-start gap-3 rounded-2xl border border-[#CBE5D6] bg-[#F2FBF6] p-4 text-[#24573D]">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#1F8B54]" />
                <p className="text-[13px] leading-snug">
                  Status transaksi selesai sudah tercatat.
                </p>
              </div>
            ) : (
              <p className="mt-5 rounded-2xl bg-[#F1F5F9] p-4 text-[13px] text-[#526378]">
                {isBuyer && transaction.status === 'DELIVERED'
                  ? 'Transaksi ini menunggu konfirmasi pembeli.'
                  : 'Aksi konfirmasi dan sengketa tersedia setelah status barang diterima.'}
              </p>
            )}
            {actionError && (
              <p role="alert" className="mt-3 text-[13px] font-medium text-[#B9382C]">
                {actionError}
              </p>
            )}

            {/* Bottom Reminder */}
            <aside className="mt-4 flex items-start gap-2.5 rounded-2xl border border-[#F0D676] bg-[#FFF7D6] p-3.5">
              <Info
                className="mt-0.5 h-4 w-4 shrink-0 text-[#8A6A10]"
                strokeWidth={2.1}
              />
              <p className="text-[12px] leading-relaxed text-[#5C4A14]">
                Tindakan konfirmasi atau sengketa akan memperbarui status
                transaksi di database. Pemrosesan pembayaran tidak dilakukan
                dari halaman ini.
              </p>
            </aside>
          </section>
        </div>
      </div>

      {/* Confirmation & Dispute Modal */}
      {modal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F213A]/45 p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setModal(null)}
        >
          <div
            className="w-full max-w-[460px] rounded-3xl border border-[#E2E8F0] bg-white p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-start justify-between gap-4">
              <h3 className="text-[18px] font-extrabold tracking-[-0.02em] text-[#12233B]">
                {modal === 'confirm'
                  ? 'Selesaikan transaksi?'
                  : 'Ajukan sengketa transaksi'}
              </h3>
              <button
                type="button"
                onClick={() => setModal(null)}
                aria-label="Tutup dialog"
                className="rounded-lg p-1 text-[#64748B] hover:bg-[#F1F5F9]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {modal === 'confirm' ? (
              <div className="space-y-4">
                <p className="text-[13.5px] leading-relaxed text-[#475569]">
                  Dengan menekan konfirmasi, transaksi senilai{' '}
                  <strong className="text-[#12233B] tabular-nums">
                    {formatRupiah(transaction.amount)}
                  </strong>{' '}
                  akan ditandai selesai. Pemrosesan pencairan dana tidak
                  dilakukan dari halaman ini.
                </p>

                <p className="text-[12.5px] text-[#64748B]">
                  Penjual: {sellerName}
                </p>
                {actionError && (
                  <p role="alert" className="text-[13px] text-[#B9382C]">
                    {actionError}
                  </p>
                )}

                <div className="flex justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setModal(null)}
                    className="rounded-full border border-[#D4DCE6] px-4 py-2 text-[13px] font-semibold text-[#334155] hover:bg-[#F8FAFC]"
                  >
                    Periksa lagi
                  </button>
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={handleConfirmRelease}
                    className="rounded-full bg-[#0B60D5] px-5 py-2 text-[13px] font-semibold text-white hover:bg-[#0950B3] disabled:opacity-60"
                  >
                    {isSaving ? 'Menyimpan...' : 'Ya, selesaikan'}
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmitDispute} className="space-y-4">
                <div className="flex items-start gap-2.5 rounded-2xl border border-[#F2C3BD] bg-[#FFF3F0] p-3.5 text-[12.5px] text-[#5B2E29]">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#DF4937]" />
                  <p>
                    Dana {formatRupiah(transaction.amount)} tetap tercatat
                    selama petugas memverifikasi laporanmu.
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="dispute-reason"
                    className="mb-1.5 block text-[13px] font-semibold text-[#334155]"
                  >
                    Alasan utama
                  </label>
                  <select
                    id="dispute-reason"
                    value={disputeReason}
                    onChange={(e) => setDisputeReason(e.target.value)}
                    className="w-full rounded-xl border border-[#D4DCE6] bg-white px-3.5 py-2.5 text-[13.5px] text-[#12233B] focus:border-[#0B60D5] focus:outline-none"
                  >
                    {DISPUTE_REASONS.map((reason) => (
                      <option key={reason} value={reason}>
                        {reason}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="dispute-note"
                    className="mb-1.5 block text-[13px] font-semibold text-[#334155]"
                  >
                    Catatan singkat
                  </label>
                  <textarea
                    id="dispute-note"
                    rows={3}
                    required
                    value={disputeNote}
                    onChange={(e) => setDisputeNote(e.target.value)}
                    placeholder="Jelaskan ketidaksesuaian yang ditemukan..."
                    className="w-full rounded-xl border border-[#D4DCE6] px-3.5 py-2.5 text-[13.5px] text-[#12233B] focus:border-[#0B60D5] focus:outline-none"
                  />
                </div>

                <p className="text-[12px] text-[#64748B]">
                  Bukti yang tercatat: {transaction.evidenceCount}. Upload file
                  belum terhubung ke storage.
                </p>
                {actionError && (
                  <p role="alert" className="text-[13px] text-[#B9382C]">
                    {actionError}
                  </p>
                )}

                <div className="flex justify-end gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setModal(null)}
                    className="rounded-full border border-[#D4DCE6] px-4 py-2 text-[13px] font-semibold text-[#334155] hover:bg-[#F8FAFC]"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={isSaving}
                    className="rounded-full bg-[#DF4937] px-5 py-2 text-[13px] font-semibold text-white hover:bg-[#C63D2D] disabled:opacity-60"
                  >
                    {isSaving ? 'Menyimpan...' : 'Kirim laporan'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
      </main>
    </div>
  );
}