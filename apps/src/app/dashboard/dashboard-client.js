"use client";

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  ArrowRight,
  Camera,
  CheckCircle2,
  ChevronRight,
  FileText,
  Headphones,
  List,
  Lock,
  Menu,
  Package,
  Plus,
  Send,
  ShieldCheck,
  Truck,
  Upload,
  Wallet,
  X,
} from 'lucide-react';
import DashboardNavbar from "@/navbar/dashboard-navbar";
import { createDashboardTransaction } from './actions';

const ITEM_ICONS = {
  package: Package,
  truck: Truck,
  camera: Camera,
};

const STATUS_META = {
  DRAFT: {
    label: 'Draft',
    className: 'bg-[#F1F5F9] text-[#64748B]',
    icon: FileText,
  },
  AWAITING_AGREEMENT: {
    label: 'Menunggu persetujuan',
    className: 'bg-[#F1F5F9] text-[#64748B]',
    icon: FileText,
  },
  AWAITING_PAYMENT: {
    label: 'Menunggu pembayaran',
    className: 'bg-[#FDF2C6] text-[#7A5B14]',
    icon: Wallet,
  },
  PAID_HELD: {
    label: 'Dana ditahan',
    className: 'bg-[#E5EFFB] text-[#28538A]',
    icon: Lock,
  },
  SHIPPED: {
    label: 'Dikirim',
    className: 'bg-[#FDF2C6] text-[#7A5B14]',
    icon: Truck,
  },
  DELIVERED: {
    label: 'Barang diterima',
    className: 'bg-[#E5EFFB] text-[#28538A]',
    icon: Package,
  },
  DISPUTED: {
    label: 'Dalam mediasi',
    className: 'bg-[#FCE7E4] text-[#A8382B]',
    icon: AlertTriangle,
  },
  RETURNING: {
    label: 'Pengembalian',
    className: 'bg-[#FCE7E4] text-[#A8382B]',
    icon: Truck,
  },
  REFUND_PENDING: {
    label: 'Menunggu refund',
    className: 'bg-[#FCE7E4] text-[#A8382B]',
    icon: Wallet,
  },
  REFUNDED: {
    label: 'Dana dikembalikan',
    className: 'bg-[#E8F7EE] text-[#287449]',
    icon: CheckCircle2,
  },
  COMPLETED: {
    label: 'Selesai',
    className: 'bg-[#E8F7EE] text-[#287449]',
    icon: CheckCircle2,
  },
  CANCELLED: {
    label: 'Dibatalkan',
    className: 'bg-[#F1F5F9] text-[#64748B]',
    icon: AlertTriangle,
  },
  EXPIRED: {
    label: 'Kedaluwarsa',
    className: 'bg-[#F1F5F9] text-[#64748B]',
    icon: AlertTriangle,
  },
};

const QUICK_QUESTIONS = [
  'Cek status pembayaran',
  'Kapan dana dicairkan?',
  'Ajukan komplain',
];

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

function getTransactionPath(transaction) {
  const path =
    transaction.status === 'DRAFT'
      ? '/dashboard/tinjau'
      : '/dashboard/transaksi';
  return `${path}/${encodeURIComponent(transaction.id)}`;
}

export default function TitipAmanPage({
  openCreateModal = false,
  fullName,
  accountType,
  accountTypeCode,
  transactions,
  summary,
  attentionTransaction,
}) {
  const router = useRouter();
  const CURRENT_USER = {
    firstName: fullName.trim().split(/\s+/)[0] || "Pengguna",
    fullName,
    role: accountType,
  };
  const fileInputRef = useRef(null);

  const [activeNav, setActiveNav] = useState('beranda');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [modal, setModal] = useState(() =>
    openCreateModal ? { type: 'new' } : null,
  );

  const [isDragging, setIsDragging] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);

  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      role: 'assistant',
      text: `Halo ${CURRENT_USER.firstName}! Aku bisa bantu cek status transaksi atau menjelaskan langkah berikutnya.`,
    },
  ]);
  const [draft, setDraft] = useState('');

  const [newTitle, setNewTitle] = useState('');
  const [newAmount, setNewAmount] = useState('');
  const [counterpartyPhone, setCounterpartyPhone] = useState('');
  const [transactionRole, setTransactionRole] = useState(
    accountTypeCode === "SELLER" ? "SELLER" : "BUYER",
  );
  const [createError, setCreateError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!modal) return;
    function onKeyDown(e) {
      if (e.key === 'Escape') setModal(null);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [modal]);

  useEffect(() => {
    if (openCreateModal) router.replace('/dashboard', { scroll: false });
  }, [openCreateModal, router]);

  function openNewTransaction() {
    setNewTitle('');
    setNewAmount('');
    setCounterpartyPhone('');
    setCreateError("");
    setTransactionRole(accountTypeCode === "SELLER" ? "SELLER" : "BUYER");
    setModal({ type: 'new' });
  }

  function handleNavSelect(id) {
    if (id === 'buat') {
      openNewTransaction();
      return;
    }
    if (id === 'transaksi') {
      router.push('/dashboard/transaksi');
      return;
    }
    setActiveNav(id);
  }

  function handleFile(file) {
    if (!file) return;
    setSelectedFile(file);
  }

  function clearFile() {
    setSelectedFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }

  function handleDrop(e) {
    e.preventDefault();
    setIsDragging(false);
    handleFile(e.dataTransfer.files?.[0]);
  }

  async function handleCreateTransaction(e) {
    e.preventDefault();
    const price = newAmount.replace(/\D/g, '');
    if (!newTitle.trim() || !price) {
      setCreateError("Isi nama barang dan nominal yang valid.");
      return;
    }

    setCreateError("");
    setIsSaving(true);
    try {
      const result = await createDashboardTransaction({
        itemName: newTitle,
        price,
        participantRole: transactionRole,
        counterpartyPhone,
        photo: selectedFile,
      });
      if (!result.ok) {
        setCreateError(result.error);
        return;
      }

      clearFile();
      setModal(null);
      router.refresh();
    } finally {
      setIsSaving(false);
    }
  }

  function sendPrompt(text) {
    const cleaned = text.trim();
    if (!cleaned) return;

    const question = cleaned.toLowerCase();
    let reply =
      "Pilih transaksi dari daftar untuk melihat status dan detail yang tersimpan.";
    if (question.includes("status") || question.includes("pembayaran")) {
      const latest = transactions[0];
      reply = latest
        ? `Transaksi terbaru ${latest.id} (${latest.title}) berstatus ${STATUS_META[latest.status].label}.`
        : "Belum ada transaksi di database untuk akun ini.";
    } else if (question.includes("cair")) {
      reply =
        "Dana hanya dapat dicairkan setelah transaksi memenuhi proses penyelesaian yang tercatat. Cek status transaksi di daftar untuk melihat perkembangannya.";
    } else if (question.includes("komplain")) {
      reply =
        "Buka transaksi terkait dari daftar. Jika transaksi sedang dalam mediasi, alasan sengketa yang tercatat akan tampil di detailnya.";
    }

    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, role: 'user', text: cleaned },
      { id: `a-${Date.now() + 1}`, role: 'assistant', text: reply },
    ]);
    setDraft('');
  }

  return (
    <div className="flex min-h-screen w-full overflow-x-hidden bg-white text-[#12233B] antialiased">
      {/* Sidebar Desktop */}
      <aside className="hidden border-r border-[#E6ECF3] lg:sticky lg:top-0 lg:block lg:h-screen lg:w-[236px] lg:shrink-0">
        <DashboardNavbar
          activeNav={activeNav}
          onSelect={handleNavSelect}
          currentUser={CURRENT_USER}
        />
      </aside>

      {/* Sidebar Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            onClick={() => setMobileMenuOpen(false)}
            className="absolute inset-0 bg-[#0F213A]/40"
            aria-hidden="true"
          />
          <aside className="relative z-10 h-full w-[264px] border-r border-[#E6ECF3]">
            <DashboardNavbar
              activeNav={activeNav}
              onSelect={handleNavSelect}
              onCloseMobile={() => setMobileMenuOpen(false)}
              currentUser={CURRENT_USER}
            />
          </aside>
        </div>
      )}

      {/* Main Content */}
      <main
        style={GRID_BG_STYLE}
        className="min-w-0 flex-1 px-4 py-6 sm:px-7 lg:px-10 lg:py-8"
      >
        <div className="mx-auto max-w-[1120px] space-y-6">
          {/* Header */}
          <header className="flex items-start justify-between gap-4 sm:items-end">
            <div className="flex items-start gap-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Buka menu navigasi"
                className="mt-1 rounded-xl border border-[#DCE4EE] bg-white p-2 text-[#12233B] lg:hidden"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div>
                <p className="text-[11px] font-bold tracking-[0.08em] text-[#64748B] uppercase">
                  Ruang transaksi
                </p>
                <h1 className="mt-0.5 text-[28px] leading-tight font-extrabold tracking-[-0.03em] text-[#12233B] sm:text-[32px]">
                  Halo, {CURRENT_USER.firstName}
                </h1>
              </div>
            </div>

            <button
              type="button"
              onClick={openNewTransaction}
              className="inline-flex shrink-0 items-center gap-2 rounded-full bg-[#0B60D5] px-5 py-2.5 text-[13.5px] font-semibold text-white transition-colors hover:bg-[#0950B3]"
            >
              <span>Transaksi baru</span>
              <Plus className="h-4 w-4" strokeWidth={2.5} />
            </button>
          </header>

          {/* KPI Cards */}
          <section
            aria-label="Ringkasan transaksi"
            className="grid grid-cols-1 gap-4 md:grid-cols-3"
          >
            <article className="flex items-center justify-between rounded-[22px] bg-[#133158] px-6 py-5 text-white">
              <div>
                <p className="text-[12.5px] font-medium text-[#B8C9DF]">
                  Dana sedang ditahan
                </p>
                <p className="mt-1 text-[27px] leading-tight font-extrabold tracking-[-0.025em] tabular-nums">
                  {formatRupiah(summary.heldAmount)}
                </p>
              </div>
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#24436D] text-[#FFD859]">
                <Wallet className="h-5 w-5" strokeWidth={2} />
              </div>
            </article>

            <article className="flex items-center justify-between rounded-[22px] bg-[#FFF1BC] px-6 py-5">
              <div>
                <p className="text-[12.5px] font-medium text-[#6B5A1E]">
                  Transaksi aktif
                </p>
                <p className="mt-1 text-[28px] leading-tight font-extrabold tracking-[-0.025em] text-[#12233B] tabular-nums">
                  {summary.activeCount}
                </p>
              </div>
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-[#12233B]">
                <List className="h-5 w-5" strokeWidth={2} />
              </div>
            </article>

            <article className="flex items-center justify-between rounded-[22px] bg-[#FDF0EC] px-6 py-5">
              <div>
                <p className="text-[12.5px] font-medium text-[#8A342A]">
                  Dalam mediasi
                </p>
                <p className="mt-1 text-[28px] leading-tight font-extrabold tracking-[-0.025em] text-[#12233B] tabular-nums">
                  {summary.openDisputeCount}
                </p>
              </div>
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-[#DF4937]">
                <AlertTriangle className="h-5 w-5" strokeWidth={2} />
              </div>
            </article>
          </section>

          {/* Main Grid */}
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1fr_328px]">
            {/* Hero Upload Card */}
            <section className="grid h-full grid-cols-1 gap-6 rounded-[26px] bg-[#133158] p-6 sm:grid-cols-[1fr_228px] sm:items-center sm:p-7">
              <div className="flex flex-col items-start">
                <h2 className="text-[24px] leading-tight font-extrabold tracking-[-0.025em] text-white sm:text-[27px]">
                  Sudah sepakat di chat?
                </h2>
                <p className="mt-2.5 max-w-[340px] text-[13.5px] leading-relaxed text-[#B9CAE0]">
                  Buat draft transaksi dengan nama barang dan nominal. Draft
                  akan disimpan ke database akunmu.
                </p>
                <button
                  type="button"
                  onClick={openNewTransaction}
                  className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#FFD859] px-5 py-2.5 text-[13.5px] font-bold text-[#11243E] transition-colors hover:bg-[#F5CC44]"
                >
                  Mulai transaksi
                  <ArrowRight className="h-4 w-4" strokeWidth={2.3} />
                </button>
              </div>

              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                className={`flex min-h-[154px] flex-col items-center justify-center rounded-2xl border-2 border-dashed text-center transition-colors ${
                  isDragging
                    ? 'border-[#FFD859] bg-[#21487A]'
                    : 'border-[#E6C553] bg-[#1B3D6A] hover:bg-[#204575]'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  onChange={(e) => handleFile(e.target.files?.[0])}
                />

                {selectedFile ? (
                  <div className="flex flex-col items-center gap-2 px-4 py-5">
                    <FileText
                      className="h-7 w-7 text-[#FFD859]"
                      strokeWidth={1.9}
                    />
                    <p className="max-w-[175px] truncate text-[12.5px] font-semibold text-white">
                      {selectedFile.name}
                    </p>
                    <button
                      type="button"
                      onClick={clearFile}
                      className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-medium text-[#E2ECF8] hover:bg-white/25"
                    >
                      <X className="h-3 w-3" />
                      Hapus
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex h-full min-h-[150px] w-full flex-col items-center justify-center px-4 py-6"
                  >
                    <Upload
                      className="mb-2.5 h-6 w-6 text-[#FFD859]"
                      strokeWidth={2.1}
                    />
                    <span className="text-[13px] leading-snug font-semibold text-white">
                      Pilih {transactionRole === "SELLER" ? "foto kondisi barang" : "bukti pembayaran"}
                      <br />
                      ({transactionRole === "SELLER" ? "slot penjual" : "slot pembeli"})
                    </span>
                  </button>
                )}
              </div>
            </section>

            <section
              className={`flex h-full flex-col justify-between rounded-[26px] border p-6 ${
                attentionTransaction
                  ? 'border-[1.5px] border-[#E45240] bg-[#FFF3F0]'
                  : 'border-[#CBE5D6] bg-[#F2FBF6]'
              }`}
            >
              <div>
                <div className="flex items-center gap-3">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white ${
                      attentionTransaction ? 'bg-[#DF4937]' : 'bg-[#1F8B54]'
                    }`}
                  >
                    {attentionTransaction ? (
                      <AlertTriangle className="h-5 w-5" strokeWidth={2.1} />
                    ) : (
                      <CheckCircle2 className="h-5 w-5" strokeWidth={2.2} />
                    )}
                  </div>
                  <h2 className="text-[17px] font-extrabold tracking-[-0.02em] text-[#12233B]">
                    {attentionTransaction
                      ? 'Transaksi dalam mediasi'
                      : 'Tidak ada sengketa terbuka'}
                  </h2>
                </div>
                <p className="mt-3 text-[13.5px] leading-relaxed text-[#4E3835]">
                  {attentionTransaction
                    ? attentionTransaction.disputeReason
                      ? `${attentionTransaction.id} · ${attentionTransaction.title}: ${attentionTransaction.disputeReason}`
                      : `${attentionTransaction.id} · ${attentionTransaction.title} sedang dalam mediasi.`
                    : 'Belum ada sengketa terbuka pada transaksi akun ini.'}
                </p>
              </div>
              {attentionTransaction && (
                <button
                  type="button"
                  onClick={() => router.push(getTransactionPath(attentionTransaction))}
                  className="mt-5 self-start rounded-full bg-[#10243E] px-5 py-2.5 text-[13px] font-semibold text-white transition-colors hover:bg-[#1C375B]"
                >
                  Lihat transaksi
                </button>
              )}
            </section>

            {/* Transaction List */}
            <div className="self-start">
              <section className="rounded-[26px] border border-[#E2E8F0] bg-white p-6">
                <div className="mb-3 flex items-center justify-between gap-4">
                  <h2 className="text-[19px] font-extrabold tracking-[-0.02em] text-[#12233B]">
                    Transaksi terbaru
                  </h2>
                  <button
                    type="button"
                    onClick={() => setModal({ type: 'all' })}
                    className="text-[13px] font-semibold text-[#0B60D5] hover:underline"
                  >
                    Lihat semua
                  </button>
                </div>

                <ul className="divide-y divide-[#EEF2F6]">
                  {transactions.length === 0 && (
                    <li className="py-6 text-center text-[13px] text-[#68798E]">
                      Belum ada transaksi di database.
                    </li>
                  )}
                  {transactions.slice(0, 5).map((tx) => {
                    const ItemIcon = ITEM_ICONS.package;
                    const badge = STATUS_META[tx.status];
                    const BadgeIcon = badge.icon;

                    return (
                      <li key={tx.id}>
                        <button
                          type="button"
                          onClick={() => router.push(getTransactionPath(tx))}
                          className="group flex w-full flex-wrap items-center justify-between gap-x-4 gap-y-3 rounded-xl px-1 py-4 text-left transition-colors hover:bg-[#F8FAFD] sm:flex-nowrap sm:px-2"
                        >
                          <div className="flex min-w-0 flex-1 items-center gap-3.5">
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#F2F5F9] text-[#182C46]">
                              <ItemIcon
                                className="h-5 w-5"
                                strokeWidth={1.9}
                              />
                            </div>
                            <div className="min-w-0">
                              <p className="truncate text-[14.5px] font-bold text-[#12233B]">
                                {tx.title}
                              </p>
                              <p className="truncate text-[12.5px] text-[#68798E]">
                                {tx.id} ·{' '}
                                {tx.counterpartyName ||
                                  'Lawan transaksi belum ditentukan'}
                              </p>
                            </div>
                          </div>

                          <div className="flex w-full items-center justify-between gap-3 sm:w-auto sm:justify-end sm:gap-4">
                            <span className="text-[14.5px] font-bold text-[#12233B] tabular-nums">
                              {formatRupiah(tx.amount)}
                            </span>

                            <span
                              className={`inline-flex w-[140px] shrink-0 items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-semibold ${badge.className}`}
                            >
                              <BadgeIcon
                                className="h-3.5 w-3.5 shrink-0"
                                strokeWidth={2}
                              />
                              <span className="truncate">{badge.label}</span>
                            </span>

                            <ChevronRight className="h-4 w-4 shrink-0 text-[#5C6D82] transition-transform group-hover:translate-x-0.5" />
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </section>
            </div>

            {/* Assistant Panel */}
            <div className="space-y-4">
              <section className="rounded-[26px] border border-[#E2E8F0] bg-white p-5">
                <div className="mb-4 flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E6F0FD] text-[#0B60D5]">
                    <Headphones className="h-5 w-5" strokeWidth={2} />
                  </div>
                  <div>
                    <h2 className="text-[15.5px] leading-tight font-extrabold tracking-[-0.02em] text-[#12233B]">
                      Asisten TitipAman
                    </h2>
                    <p className="text-[12px] text-[#68798E]">Chat bantuan</p>
                  </div>
                </div>

                <div className="max-h-[210px] space-y-2.5 overflow-y-auto pr-0.5">
                  {messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`rounded-2xl px-3.5 py-3 text-[13px] leading-relaxed ${
                        msg.role === 'user'
                          ? 'ml-6 bg-[#133158] text-white'
                          : 'bg-[#EAF2FC] text-[#1D3554]'
                      }`}
                    >
                      {msg.text}
                    </div>
                  ))}
                </div>

                <div className="mt-3.5 space-y-2">
                  {QUICK_QUESTIONS.map((question) => (
                    <button
                      key={question}
                      type="button"
                      onClick={() => sendPrompt(question)}
                      className="flex w-full items-center justify-between rounded-full border border-[#1A68D8] bg-white px-4 py-2 text-left text-[13px] font-semibold text-[#0B60D5] transition-colors hover:bg-[#F0F6FE]"
                    >
                      <span>{question}</span>
                      <ChevronRight
                        className="h-4 w-4 shrink-0"
                        strokeWidth={2.2}
                      />
                    </button>
                  ))}
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    sendPrompt(draft);
                  }}
                  className="mt-3.5 flex items-center gap-2 rounded-full bg-[#F4F7FB] py-1.5 pr-1.5 pl-4"
                >
                  <input
                    type="text"
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder="Tulis pertanyaan..."
                    aria-label="Tulis pertanyaan untuk asisten"
                    className="min-w-0 flex-1 bg-transparent text-[13px] text-[#12233B] placeholder:text-[#7D8DA2] focus:outline-none"
                  />
                  <button
                    type="submit"
                    aria-label="Kirim pertanyaan"
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#0B60D5] transition-colors hover:bg-[#E1ECFC]"
                  >
                    <Send className="h-4 w-4" strokeWidth={2} />
                  </button>
                </form>
              </section>

              <aside className="flex items-start gap-3 rounded-2xl border border-[#F0C63E] bg-[#FFD859] p-4">
                <ShieldCheck
                  className="mt-0.5 h-5 w-5 shrink-0 text-[#12233B]"
                  strokeWidth={2}
                />
                <p className="text-[12.5px] leading-snug font-semibold text-[#17283F]">
                  Jangan transfer langsung ke rekening penjual. Selalu bayar
                  lewat rekening virtual TitipAman.
                </p>
              </aside>
            </div>
          </div>
        </div>
      </main>

      {/* Action Modal */}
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
                {modal.type === 'new' && 'Buat transaksi baru'}
                {modal.type === 'all' && 'Semua transaksi'}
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

            {modal.type === 'new' && (
              <form onSubmit={handleCreateTransaction} className="space-y-4">
                <p className="rounded-xl bg-[#EAF2FC] px-3.5 py-2 text-[12.5px] text-[#1D4B8F]">
                  Nomor pihak lawan harus terdaftar. Penjual dan pembeli masing-masing mengunggah bukti verifikasinya.
                </p>
                {accountTypeCode === "BOTH" && (
                  <div>
                    <label
                      htmlFor="tx-role"
                      className="mb-1.5 block text-[13px] font-semibold text-[#334155]"
                    >
                      Peran saya
                    </label>
                    <select
                      id="tx-role"
                      value={transactionRole}
                      onChange={(e) => {
                        setTransactionRole(e.target.value);
                        clearFile();
                      }}
                      className="w-full rounded-xl border border-[#D4DCE6] px-3.5 py-2.5 text-[13.5px] focus:border-[#0B60D5] focus:outline-none"
                    >
                      <option value="BUYER">Pembeli</option>
                      <option value="SELLER">Penjual</option>
                    </select>
                  </div>
                )}
                <div>
                  <label
                    htmlFor="tx-counterparty-phone"
                    className="mb-1.5 block text-[13px] font-semibold text-[#334155]"
                  >
                    Nomor WhatsApp {transactionRole === "BUYER" ? "penjual" : "pembeli"}
                  </label>
                  <input
                    id="tx-counterparty-phone"
                    type="tel"
                    autoComplete="tel"
                    required
                    value={counterpartyPhone}
                    onChange={(e) => setCounterpartyPhone(e.target.value)}
                    placeholder="08xxxxxxxxxx"
                    className="w-full rounded-xl border border-[#D4DCE6] px-3.5 py-2.5 text-[13.5px] focus:border-[#0B60D5] focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="tx-title"
                    className="mb-1.5 block text-[13px] font-semibold text-[#334155]"
                  >
                    Nama barang
                  </label>
                  <input
                    id="tx-title"
                    type="text"
                    required
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="Mis. Lensa 50mm f/1.8"
                    className="w-full rounded-xl border border-[#D4DCE6] px-3.5 py-2.5 text-[13.5px] focus:border-[#0B60D5] focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="tx-amount"
                    className="mb-1.5 block text-[13px] font-semibold text-[#334155]"
                  >
                    Nominal kesepakatan (Rp)
                  </label>
                  <input
                    id="tx-amount"
                    type="text"
                    inputMode="numeric"
                    required
                    value={newAmount}
                    onChange={(e) => setNewAmount(e.target.value)}
                    placeholder="1500000"
                    className="w-full rounded-xl border border-[#D4DCE6] px-3.5 py-2.5 text-[13.5px] tabular-nums focus:border-[#0B60D5] focus:outline-none"
                  />
                </div>
                {createError && (
                  <p role="alert" className="text-[13px] font-medium text-[#B9382C]">
                    {createError}
                  </p>
                )}
                <div className="flex justify-end gap-2.5 pt-2">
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
                    className="rounded-full bg-[#0B60D5] px-5 py-2 text-[13px] font-semibold text-white hover:bg-[#0950B3] disabled:cursor-wait disabled:opacity-60"
                  >
                    {isSaving ? "Menyimpan..." : "Simpan draft"}
                  </button>
                </div>
              </form>
            )}

            {modal.type === 'all' && (
              <div className="space-y-3">
                <ul className="divide-y divide-[#EEF2F6]">
                  {transactions.length === 0 && (
                    <li className="py-6 text-center text-[13px] text-[#68798E]">
                      Belum ada transaksi di database.
                    </li>
                  )}
                  {transactions.map((tx) => (
                    <li
                      key={tx.id}
                      className="py-2.5 text-[13.5px]"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setModal(null);
                          router.push(getTransactionPath(tx));
                        }}
                        className="flex w-full items-center justify-between gap-4 text-left hover:text-[#0B60D5]"
                      >
                        <div>
                          <p className="font-semibold">{tx.title}</p>
                          <p className="text-[12px] text-[#64748B]">
                            {tx.id} · {STATUS_META[tx.status].label}
                          </p>
                        </div>
                        <span className="font-bold tabular-nums">
                          {formatRupiah(tx.amount)}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
                <div className="flex justify-end pt-2">
                  <button
                    type="button"
                    onClick={() => setModal(null)}
                    className="rounded-full bg-[#10243E] px-5 py-2 text-[13px] font-semibold text-white"
                  >
                    Tutup
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
