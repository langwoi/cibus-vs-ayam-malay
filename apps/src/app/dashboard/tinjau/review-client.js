"use client";

import { Fragment, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Check,
  FileText,
  Image as ImageIcon,
  Info,
  Menu,
  Pencil,
  Upload,
  X,
} from 'lucide-react';
import DashboardNavbar from '@/navbar/dashboard-navbar';
import {
  linkDraftCounterparty,
  saveDraftContract,
  uploadTransactionEvidence,
} from '../actions.js';

const STEPS = [
  { number: 1, label: 'Unggah bukti', state: 'done' },
  { number: 2, label: 'Tinjau kontrak', state: 'active' },
  { number: 3, label: 'Periksa risiko', state: 'upcoming' },
  { number: 4, label: 'Bayar aman', state: 'upcoming' },
];

const CONTRACT_FIELDS = [
  { key: 'barang', label: 'Barang', editable: true },
  { key: 'harga', label: 'Harga disepakati', isPrice: true, editable: true },
  { key: 'kondisi', label: 'Kondisi yang dijanjikan', editable: true },
  { key: 'kelengkapan', label: 'Kelengkapan', editable: true },
  { key: 'penjual', label: 'Penjual', editable: false },
  { key: 'rekening', label: 'Rekening penjual', editable: false },
];

const EVIDENCE_SLOTS = [
  {
    kind: "SELLER_CONDITION_PHOTO",
    role: "Penjual",
    label: "Foto kondisi barang",
    description: "Diunggah oleh akun penjual untuk menunjukkan kondisi barang.",
  },
  {
    kind: "BUYER_PAYMENT_PROOF",
    role: "Pembeli",
    label: "Bukti pembayaran",
    description:
      "Diunggah oleh akun pembeli. Foto ini tidak menggantikan verifikasi pembayaran di sistem.",
  },
];

const TAG_STYLES = {
  yellow: 'bg-[#FFD859] text-[#152438] hover:bg-[#F5CC44]',
  blue: 'bg-[#E2ECFA] text-[#1A3B66] hover:bg-[#D4E3F7]',
  alert:
    'border border-[#E36F62] bg-[#FFF5F3] text-[#A63529] hover:bg-[#FCEAE6]',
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
  return idrFormatter.format(BigInt(amount || '0')).replace(/\s/g, '');
}

const AI_VERDICT_LABELS = {
  safe: 'Risiko rendah',
  need_review: 'Perlu ditinjau',
  high_risk: 'Risiko tinggi',
};

function EvidenceAnalysis({ photo, kind, canEditDraft, onUseAmount }) {
  if (!photo.analysis) {
    if (!photo.analysisError) return null;
    return (
      <p
        role="status"
        className="mt-2 rounded-lg bg-[#FFF5F3] px-2.5 py-2 text-[11px] leading-relaxed text-[#A63529]"
      >
        Foto tersimpan, tetapi analisis AI belum tersedia: {photo.analysisError}
      </p>
    );
  }

  const { analysis } = photo;
  const score =
    typeof analysis.score === 'number'
      ? `${Math.round(analysis.score * 100)}%`
      : null;
  const ocrSignal = Array.isArray(analysis.signals)
    ? analysis.signals.find((signal) => signal.name === 'transfer_proof_ocr')
    : null;
  const extracted = ocrSignal?.detail?.extracted;
  const receiptAmount =
    Number.isSafeInteger(extracted?.amount) && extracted.amount > 0
      ? String(extracted.amount)
      : null;

  return (
    <div className="mt-2 rounded-lg border border-[#DCE7F3] bg-white px-2.5 py-2 text-[11px] text-[#42546A]">
      {photo.analysisError && (
        <p role="status" className="mb-1.5 text-[#A63529]">
          {photo.analysisError}
        </p>
      )}
      <p className="font-bold text-[#1C3C63]">
        Analisis AI: {AI_VERDICT_LABELS[analysis.verdict] || 'Hasil tersedia'}
        {score ? ` · risiko ${score}` : ''}
      </p>
      {kind === 'BUYER_PAYMENT_PROOF' && extracted && (
        <div className="mt-1.5 space-y-0.5">
          {receiptAmount && (
            <p>Nominal terbaca: {formatRupiah(receiptAmount)}</p>
          )}
          {extracted.tx_status && <p>Status terbaca: {extracted.tx_status}</p>}
          {extracted.recipient_name && (
            <p>Nama penerima terbaca: {extracted.recipient_name}</p>
          )}
          {canEditDraft && receiptAmount && (
            <button
              type="button"
              onClick={() => onUseAmount(receiptAmount)}
              className="mt-1 font-bold text-[#1C54A1] underline underline-offset-2"
            >
              Gunakan nominal untuk harga draf
            </button>
          )}
        </div>
      )}
      {Array.isArray(analysis.reasons) && analysis.reasons.length > 0 && (
        <p className="mt-1.5">
          Catatan: {analysis.reasons.map((reason) => reason.replaceAll('_', ' ')).join(', ')}
        </p>
      )}
      <p className="mt-1.5 text-[#64748B]">
        Hasil AI hanya saran; pembayaran tetap perlu diverifikasi secara manual.
      </p>
    </div>
  );
}

export default function ReviewDraftClient({
  draft,
  contract: initialContract,
  photos: initialPhotos,
  counterpartyLinked,
  canLinkCounterparty,
  canEditDraft,
  canUploadSellerEvidence,
  canUploadBuyerEvidence,
  chatItems,
  currentUser,
}) {
  const router = useRouter();
  const photoInputRefs = useRef({});
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [contract, setContract] = useState(initialContract);
  const [photos, setPhotos] = useState(initialPhotos);
  const [editingField, setEditingField] = useState(null);
  const [fieldDraft, setFieldDraft] = useState('');
  const [isBulkEditing, setIsBulkEditing] = useState(false);
  const [highlightedFields, setHighlightedFields] = useState([]);
  const [previewPhoto, setPreviewPhoto] = useState(null);
  const [submittedNotice, setSubmittedNotice] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [counterpartyPhone, setCounterpartyPhone] = useState("");
  const [isLinkingCounterparty, setIsLinkingCounterparty] = useState(false);
  const [counterpartyError, setCounterpartyError] = useState("");
  const [uploadingEvidenceKind, setUploadingEvidenceKind] = useState(null);
  const [saveError, setSaveError] = useState('');
  const [uploadError, setUploadError] = useState('');

  useEffect(() => {
    if (highlightedFields.length === 0) return;
    const timer = setTimeout(() => setHighlightedFields([]), 1600);
    return () => clearTimeout(timer);
  }, [highlightedFields]);

  useEffect(() => {
    function onKeyDown(e) {
      if (e.key === 'Escape') {
        if (previewPhoto) setPreviewPhoto(null);
        if (editingField) setEditingField(null);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [previewPhoto, editingField]);

  function startFieldEdit(key) {
    if (!canEditDraft || isBulkEditing) return;
    setEditingField(key);
    setFieldDraft(String(contract[key]));
    setSubmittedNotice(false);
  }

  function saveFieldEdit(key) {
    if (key === 'harga') {
      const digits = fieldDraft.replace(/\D/g, '');
      if (!digits || BigInt(digits) <= 0n) {
        setSaveError('Harga harus berupa angka positif.');
        return;
      }
      setContract((prev) => ({ ...prev, harga: digits }));
    } else if (fieldDraft.trim()) {
      setContract((prev) => ({ ...prev, [key]: fieldDraft.trim() }));
    }
    setSaveError('');
    setEditingField(null);
  }

  function handleBulkChange(key, rawValue) {
    if (key === 'harga') {
      const digits = rawValue.replace(/\D/g, '');
      setContract((prev) => ({ ...prev, harga: digits }));
      return;
    }
    setContract((prev) => ({ ...prev, [key]: rawValue }));
  }

  async function handleNextStep() {
    setSaveError('');
    const updatedContract = { ...contract };
    if (editingField) {
      if (editingField === 'harga') {
        const digits = fieldDraft.replace(/\D/g, '');
        if (!digits || BigInt(digits) <= 0n) {
          setSaveError('Harga harus berupa angka positif.');
          return;
        }
        updatedContract.harga = digits;
      } else if (fieldDraft.trim()) {
        updatedContract[editingField] = fieldDraft.trim();
      }
    }

    if (!/^[1-9]\d{0,17}$/.test(String(updatedContract.harga))) {
      setSaveError('Harga harus berupa angka positif.');
      return;
    }
    if (!canEditDraft) return;
    const missingEvidence = EVIDENCE_SLOTS.filter(
      (slot) => !photos.some((photo) => photo.kind === slot.kind),
    );
    if (missingEvidence.length > 0) {
      setSaveError(
        `Perlu menunggu unggahan dari ${missingEvidence.map((slot) => slot.role.toLowerCase()).join(" dan ")} sebelum lanjut.`,
      );
      return;
    }

    setIsSaving(true);
    try {
      const result = await saveDraftContract({
        code: draft.id,
        itemName: updatedContract.barang,
        price: String(updatedContract.harga),
        conditionNotes: updatedContract.kondisi,
        completeness: updatedContract.kelengkapan,
      });
      if (!result.ok) {
        setSaveError(result.error);
        return;
      }

      setContract(updatedContract);
      setEditingField(null);
      setIsBulkEditing(false);
      setSubmittedNotice(true);
      router.refresh();
    } finally {
      setIsSaving(false);
    }
  }

  async function handlePhotoUpload(event, evidenceKind) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setUploadError('');
    setUploadingEvidenceKind(evidenceKind);
    try {
      const result = await uploadTransactionEvidence(
        draft.id,
        evidenceKind,
        file,
      );
      if (!result.ok) {
        setUploadError(result.error);
        return;
      }
      setPhotos((previous) => [...previous, result.photo]);
      setSubmittedNotice(false);
      setSaveError('');
      router.refresh();
    } finally {
      setUploadingEvidenceKind(null);
    }
  }

  function useReceiptAmount(amount) {
    if (!canEditDraft || !/^[1-9]\d{0,17}$/.test(amount)) return;
    setContract((previous) => ({ ...previous, harga: amount }));
    setEditingField(null);
    setFieldDraft('');
    setIsBulkEditing(false);
    setHighlightedFields(['harga']);
    setSaveError('');
    setSubmittedNotice(false);
  }

  async function handleLinkCounterparty(event) {
    event.preventDefault();
    setCounterpartyError("");
    setIsLinkingCounterparty(true);
    try {
      const result = await linkDraftCounterparty(draft.id, counterpartyPhone);
      if (!result.ok) {
        setCounterpartyError(result.error);
        return;
      }
      setCounterpartyPhone("");
      router.refresh();
    } finally {
      setIsLinkingCounterparty(false);
    }
  }

  const completedEvidenceCount = EVIDENCE_SLOTS.filter((slot) =>
    photos.some((photo) => photo.kind === slot.kind),
  ).length;
  const summaryPill = `Bukti wajib ${completedEvidenceCount}/2`;
  const legacyPhotos = photos.filter((photo) => photo.kind === "ITEM_PHOTO");

  function handleToggleBulkEdit() {
    if (!canEditDraft) return;
    setEditingField(null);
    setSubmittedNotice(false);
    setSaveError('');
    setIsBulkEditing((prev) => !prev);
  }

  function handleNavSelect(id) {
    if (id === 'beranda') router.push('/dashboard');
    if (id === 'transaksi') router.push('/dashboard/transaksi');
    if (id === 'buat') router.push('/dashboard?create=1');
  }

  return (
    <div className="flex min-h-screen w-full bg-white text-[#12233B] antialiased">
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
        className="min-h-screen min-w-0 flex-1 overflow-x-clip px-4 py-6 sm:px-7 lg:px-10 lg:py-8"
      >
      <div className="mx-auto max-w-[1120px] space-y-6">
        {/* Header */}
        <header className="flex items-start gap-3">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Buka menu navigasi"
            className="mt-1 rounded-xl border border-[#DCE4EE] bg-white p-2 lg:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div>
            <p className="text-[11px] font-bold tracking-[0.08em] text-[#64748B] uppercase">
              Transaksi baru · Langkah 2 dari 4
            </p>
            <h1 className="mt-1 text-[28px] leading-tight font-extrabold tracking-[-0.03em] text-[#12233B] sm:text-[32px]">
              Tinjau hasil bacaan chat
            </h1>
          </div>
        </header>

        {/* Stepper */}
        <nav aria-label="Tahap pembuatan transaksi" className="flex flex-wrap items-center gap-2">
          {STEPS.map((step, index) => {
            const isDone = step.state === 'done';
            const isActive = step.state === 'active';

            return (
              <Fragment key={step.number}>
                {index > 0 && (
                  <span
                    aria-hidden="true"
                    className="hidden h-px w-4 bg-[#CBD5E1] sm:block"
                  />
                )}

                <div
                  aria-current={isActive ? 'step' : undefined}
                  className={`inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-[12.5px] whitespace-nowrap ${
                    isActive
                      ? 'bg-[#10243E] font-bold text-white'
                      : isDone
                        ? 'bg-[#EAF2FC] font-semibold text-[#132B4F]'
                        : 'border border-[#E2E8F0] bg-white font-medium text-[#64748B]'
                  }`}
                >
                  <span
                    className={`flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full text-[11px] font-extrabold tabular-nums ${
                      isActive
                        ? 'bg-[#FFD859] text-[#10243E]'
                        : isDone
                          ? 'bg-[#0B60D5] text-white'
                          : 'bg-[#EEF2F7] text-[#64748B]'
                    }`}
                  >
                    {isDone ? (
                      <Check className="h-3.5 w-3.5" strokeWidth={2.8} />
                    ) : (
                      step.number
                    )}
                  </span>
                  <span>{step.label}</span>
                </div>
              </Fragment>
            );
          })}
        </nav>

        {/* Main 2-Column Layout */}
        <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[1.22fr_0.92fr]">
          {/* Left Panel: WhatsApp Proof */}
          <section className="rounded-[26px] border border-[#E2E8F0] bg-white p-5 sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-[19px] font-extrabold tracking-[-0.02em] text-[#12233B]">
                Bukti verifikasi penjual & pembeli
              </h2>

              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EAF2FC] px-3 py-1.5 text-[12px] font-semibold text-[#1E5094]">
                <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
                {summaryPill}
              </span>
            </div>

            {!counterpartyLinked && canLinkCounterparty && (
              <form
                onSubmit={handleLinkCounterparty}
                className="mb-4 rounded-[18px] border border-[#E6ECF3] bg-[#F8FAFC] p-3.5"
              >
                <label
                  htmlFor="counterparty-phone"
                  className="block text-[13px] font-bold text-[#12233B]"
                >
                  Hubungkan akun {canUploadSellerEvidence ? "pembeli" : "penjual"}
                </label>
                <p className="mt-1 text-[11.5px] leading-relaxed text-[#64748B]">
                  Masukkan nomor WhatsApp terverifikasi agar pihak lawan bisa membuka transaksi dan mengunggah buktinya sendiri.
                </p>
                <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                  <input
                    id="counterparty-phone"
                    type="tel"
                    autoComplete="tel"
                    required
                    value={counterpartyPhone}
                    onChange={(event) => setCounterpartyPhone(event.target.value)}
                    placeholder="08xxxxxxxxxx"
                    className="min-w-0 flex-1 rounded-xl border border-[#D4DCE6] bg-white px-3.5 py-2.5 text-[13px] focus:border-[#0B60D5] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={isLinkingCounterparty}
                    className="rounded-xl bg-[#0B60D5] px-4 py-2.5 text-[12.5px] font-bold text-white hover:bg-[#0950B3] disabled:cursor-wait disabled:opacity-60"
                  >
                    {isLinkingCounterparty ? "Menghubungkan..." : "Hubungkan"}
                  </button>
                </div>
                {counterpartyError && (
                  <p role="alert" className="mt-2 text-[12px] font-medium text-[#B9382C]">
                    {counterpartyError}
                  </p>
                )}
              </form>
            )}

            {/* Chat Transcript Box */}
            <div className="space-y-3 rounded-[18px] bg-[#F4F7FC] p-4 sm:p-5">
              {chatItems.length === 0 ? (
                <p className="rounded-[14px] border border-dashed border-[#D5DFEC] bg-white/70 px-4 py-5 text-center text-[13px] text-[#64748B]">
                  Belum ada riwayat chat yang tersimpan untuk transaksi ini.
                </p>
              ) : (
                chatItems.map((item) => {
                if (item.type === 'bubble') {
                  const isBuyer = item.sender === 'buyer';

                  return (
                    <div
                      key={item.id}
                      className={`flex ${isBuyer ? 'justify-end' : 'justify-start'}`}
                    >
                      <p
                        className={`max-w-[85%] rounded-[14px] px-4 py-2.5 text-[13.5px] leading-relaxed sm:max-w-[78%] ${
                          isBuyer
                            ? 'bg-[#D7E8FC] text-[#152B46]'
                            : 'border border-[#E7EDF5] bg-white text-[#1B2F48]'
                        }`}
                      >
                        {item.text}
                      </p>
                    </div>
                  );
                }

                return (
                  <div key={item.id} className="flex justify-start">
                    <button
                      type="button"
                      onClick={() => setHighlightedFields(item.targetFields)}
                      className={`inline-flex max-w-full flex-wrap items-center gap-1 rounded-full px-3.5 py-1.5 text-left text-[12px] transition-colors ${TAG_STYLES[item.tone]}`}
                    >
                      <ArrowRight
                        className="h-3.5 w-3.5 shrink-0"
                        strokeWidth={2.2}
                      />
                      <span className="font-medium">{item.label}</span>
                      <span className="font-bold">{item.value}</span>
                    </button>
                  </div>
                );
                })
              )}
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              {EVIDENCE_SLOTS.map((slot) => {
                const canUpload =
                  slot.kind === "SELLER_CONDITION_PHOTO"
                    ? canUploadSellerEvidence
                    : canUploadBuyerEvidence;
                const slotPhotos = photos.filter(
                  (photo) => photo.kind === slot.kind,
                );
                const isUploadingThis = uploadingEvidenceKind === slot.kind;

                return (
                  <section
                    key={slot.kind}
                    className="rounded-[18px] border border-[#E6ECF3] bg-[#FBFCFE] p-3.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-[13px] font-bold text-[#12233B]">
                          {slot.label}
                        </h3>
                        <p className="mt-1 text-[11.5px] leading-relaxed text-[#64748B]">
                          {slot.description}
                        </p>
                      </div>
                      <span className="shrink-0 rounded-full bg-[#E7F1FD] px-2.5 py-1 text-[11px] font-bold text-[#1C54A1]">
                        {slot.role}
                      </span>
                    </div>

                    <input
                      ref={(element) => {
                        photoInputRefs.current[slot.kind] = element;
                      }}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="sr-only"
                      disabled={!canUpload || uploadingEvidenceKind !== null}
                      onChange={(event) =>
                        handlePhotoUpload(event, slot.kind)
                      }
                    />
                    {canUpload ? (
                      <button
                        type="button"
                        disabled={uploadingEvidenceKind !== null}
                        onClick={() =>
                          photoInputRefs.current[slot.kind]?.click()
                        }
                        className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-[#C5D4E6] bg-white px-3 py-2.5 text-[12px] font-bold text-[#1C54A1] transition-colors hover:border-[#0B60D5] disabled:cursor-wait disabled:opacity-60"
                      >
                        <Upload className="h-4 w-4" strokeWidth={2} />
                        {isUploadingThis
                          ? "Mengunggah & menganalisis..."
                          : `Unggah ${slot.label.toLowerCase()}`}
                      </button>
                    ) : (
                      <p className="mt-3 rounded-xl bg-[#F1F5F9] px-3 py-2.5 text-[11.5px] text-[#64748B]">
                        Slot ini hanya dapat diisi oleh pihak {slot.role.toLowerCase()}.
                      </p>
                    )}

                    {slotPhotos.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {slotPhotos.map((photo) => (
                          <div key={photo.id} className="min-w-0 flex-1 basis-full sm:basis-[calc(50%-0.25rem)]">
                            <button
                              type="button"
                              onClick={() => setPreviewPhoto(photo)}
                              aria-label={`Lihat ${photo.label}`}
                              className="group relative h-[82px] w-[96px] overflow-hidden rounded-xl border border-[#E6ECF3] bg-white"
                            >
                              {photo.url ? (
                                <Image
                                  src={photo.url}
                                  alt={photo.label}
                                  fill
                                  unoptimized
                                  className="object-cover"
                                />
                              ) : (
                                <span className="flex h-full items-center justify-center text-[#5C6D82]">
                                  <ImageIcon className="h-6 w-6" strokeWidth={1.7} />
                                </span>
                              )}
                            </button>
                            <EvidenceAnalysis
                              photo={photo}
                              kind={slot.kind}
                              canEditDraft={canEditDraft}
                              onUseAmount={useReceiptAmount}
                            />
                          </div>
                        ))}
                      </div>
                    )}
                  </section>
                );
              })}
            </div>
            {legacyPhotos.length > 0 && (
              <div className="mt-4">
                <p className="mb-2 text-[12px] font-semibold text-[#64748B]">
                  Foto barang yang sudah tersimpan
                </p>
                <div className="flex flex-wrap gap-2">
                  {legacyPhotos.map((photo) => (
                    <button
                      key={photo.id}
                      type="button"
                      onClick={() => setPreviewPhoto(photo)}
                      aria-label={`Lihat ${photo.label}`}
                      className="group relative h-[82px] w-[96px] overflow-hidden rounded-xl border border-[#E6ECF3] bg-white"
                    >
                      {photo.url ? (
                        <Image
                          src={photo.url}
                          alt={photo.label}
                          fill
                          unoptimized
                          className="object-cover"
                        />
                      ) : (
                        <span className="flex h-full items-center justify-center text-[#5C6D82]">
                          <ImageIcon className="h-6 w-6" strokeWidth={1.7} />
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {completedEvidenceCount < EVIDENCE_SLOTS.length &&
              counterpartyLinked && (
                <button
                  type="button"
                  onClick={() => router.refresh()}
                  className="mt-3 text-[11.5px] font-semibold text-[#1C54A1] underline underline-offset-2"
                >
                  Perbarui status bukti dari pihak lain
                </button>
              )}
            {uploadError && (
              <p role="alert" className="mt-3 text-[12.5px] font-medium text-[#B9382C]">
                {uploadError}
              </p>
            )}
          </section>

          {/* Right Panel: Digital Contract Draft */}
          <section className="rounded-[26px] border-[1.5px] border-[#10243E] bg-white p-5 sm:p-6 xl:sticky xl:top-6">
            <div className="mb-5 flex items-center gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FFD859] text-[#10243E]">
                <FileText className="h-5 w-5" strokeWidth={2} />
              </div>
              <div className="min-w-0">
                <h2 className="text-[18.5px] leading-tight font-extrabold tracking-[-0.02em] text-[#12233B]">
                  Draf kontrak digital
                </h2>
                <p className="mt-0.5 truncate text-[12px] text-[#64748B] tabular-nums">
                  {draft.id} · {draft.statusText}
                </p>
              </div>
            </div>

            {/* Contract Fields */}
            <dl className="divide-y divide-[#E2E8F0]">
              {CONTRACT_FIELDS.map((field) => {
                const isInlineEdit = editingField === field.key;
                const isHighlighted = highlightedFields.includes(field.key);

                return (
                  <div
                    key={field.key}
                    className={`rounded-lg px-2 py-3.5 transition-colors first:pt-2 ${
                      isHighlighted ? 'bg-[#FFF5CC]' : ''
                    }`}
                  >
                    <dt className="text-[11.5px] font-medium text-[#64748B]">
                      {field.label}
                    </dt>

                    <dd className="mt-1">
                      {isBulkEditing && field.editable ? (
                        <input
                          type="text"
                          inputMode={field.isPrice ? 'numeric' : 'text'}
                          maxLength={field.isPrice ? 18 : undefined}
                          value={
                            field.isPrice
                              ? contract.harga || ''
                              : contract[field.key]
                          }
                          onChange={(e) =>
                            handleBulkChange(field.key, e.target.value)
                          }
                          aria-label={field.label}
                          className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-[13.5px] font-semibold text-[#12233B] tabular-nums focus:border-[#0B60D5] focus:outline-none"
                        />
                      ) : isInlineEdit ? (
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            autoFocus
                            inputMode={field.isPrice ? 'numeric' : 'text'}
                            maxLength={field.isPrice ? 18 : undefined}
                            value={fieldDraft}
                            onChange={(e) => setFieldDraft(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') saveFieldEdit(field.key);
                              if (e.key === 'Escape') setEditingField(null);
                            }}
                            aria-label={`Ubah ${field.label}`}
                            className="min-w-0 flex-1 rounded-xl border border-[#0B60D5] bg-white px-3 py-1.5 text-[13.5px] font-semibold text-[#12233B] tabular-nums focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => saveFieldEdit(field.key)}
                            aria-label="Simpan perubahan"
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#0B60D5] text-white hover:bg-[#0950B3]"
                          >
                            <Check className="h-4 w-4" strokeWidth={2.4} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingField(null)}
                            aria-label="Batal ubah"
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#D4DCE6] text-[#64748B] hover:bg-[#F1F5F9]"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center justify-between gap-3">
                          <span
                            className={
                              field.isPrice
                                ? 'text-[26px] leading-tight font-extrabold tracking-[-0.025em] text-[#0B60D5] tabular-nums'
                                : 'text-[14px] leading-snug font-bold text-[#12233B]'
                            }
                          >
                            {field.isPrice
                              ? formatRupiah(contract.harga)
                              : contract[field.key]}
                          </span>

                          {field.editable && canEditDraft && (
                            <button
                              type="button"
                              onClick={() => startFieldEdit(field.key)}
                              aria-label={`Edit ${field.label}`}
                              className="shrink-0 rounded-lg p-1.5 text-[#64748B] transition-colors hover:bg-[#F1F5F9] hover:text-[#10243E]"
                            >
                              <Pencil className="h-4 w-4" strokeWidth={1.9} />
                            </button>
                          )}
                        </div>
                      )}
                    </dd>
                  </div>
                );
              })}
            </dl>

            {/* Info Callout */}
            <aside className="mt-4 flex items-start gap-2.5 rounded-2xl border border-[#EFE09A] bg-[#FFF4C6] px-3.5 py-3">
              <Info
                className="mt-0.5 h-4 w-4 shrink-0 text-[#7A6012]"
                strokeWidth={2.1}
              />
              <p className="text-[12px] leading-relaxed text-[#564516]">
                Penjual harus menyetujui kontrak ini sebelum pembayaran dibuka.
                Tidak ada dana yang bergerak di tahap ini.
              </p>
            </aside>

            {submittedNotice && (
              <div className="mt-3 flex items-center justify-between gap-3 rounded-2xl border border-[#CBE5D6] bg-[#F2FBF6] px-3.5 py-2.5 text-[12.5px] font-medium text-[#1D5B3A]">
                <span>
                  Draf {draft.id} berhasil disimpan.
                </span>
                <button
                  type="button"
                  onClick={() => setSubmittedNotice(false)}
                  aria-label="Tutup pesan"
                  className="rounded p-0.5 hover:bg-[#DFF3E8]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            {/* Footer Actions */}
            {canEditDraft ? (
              <div className="mt-5 flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleToggleBulkEdit}
                  className="rounded-full border-[1.5px] border-[#10243E] bg-white px-5 py-2.5 text-[13px] font-bold text-[#10243E] transition-colors hover:bg-[#F4F7FB]"
                >
                  {isBulkEditing ? 'Selesai edit' : 'Edit kontrak'}
                </button>

                <button
                  type="button"
                  disabled={isSaving}
                  onClick={handleNextStep}
                  className="inline-flex min-w-[190px] flex-1 items-center justify-center gap-2 rounded-full bg-[#0B60D5] px-5 py-2.5 text-[13px] font-bold text-white transition-colors hover:bg-[#0950B3] disabled:cursor-wait disabled:opacity-60"
                >
                  <span>{isSaving ? 'Menyimpan...' : 'Lanjut periksa risiko'}</span>
                  <ArrowRight className="h-4 w-4" strokeWidth={2.4} />
                </button>
              </div>
            ) : (
              <p className="mt-5 rounded-xl bg-[#F1F5F9] px-3.5 py-3 text-[12px] leading-relaxed text-[#64748B]">
                Kontrak hanya dapat diedit pembuat draft. Pembuat dapat melanjutkan setelah bukti penjual dan pembeli lengkap.
              </p>
            )}
            {saveError && (
              <p role="alert" className="mt-3 text-[12.5px] font-medium text-[#B9382C]">
                {saveError}
              </p>
            )}
          </section>
        </div>
      </div>

      {/* Photo Preview Modal */}
      {previewPhoto && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setPreviewPhoto(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F213A]/45 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[440px] rounded-3xl border border-[#E2E8F0] bg-white p-5"
          >
            <div className="mb-4 flex items-center justify-between gap-3">
              <h3 className="text-[16px] font-extrabold text-[#12233B]">
                {previewPhoto.label}
              </h3>
              <button
                type="button"
                onClick={() => setPreviewPhoto(null)}
                aria-label="Tutup pratinjau foto"
                className="rounded-lg p-1 text-[#64748B] hover:bg-[#F1F5F9]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex h-[220px] items-center justify-center overflow-hidden rounded-2xl bg-[#F2F5F9] text-[#5C6D82]">
              {previewPhoto.url ? (
                <Image
                  src={previewPhoto.url}
                  alt={previewPhoto.label}
                  width={880}
                  height={440}
                  unoptimized
                  className="h-full w-full object-contain"
                />
              ) : (
                <ImageIcon className="h-12 w-12" strokeWidth={1.5} />
              )}
            </div>

            <p className="mt-4 text-[13px] leading-relaxed text-[#475569]">
              {previewPhoto.note}
            </p>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setPreviewPhoto(null)}
                className="rounded-full bg-[#10243E] px-5 py-2 text-[13px] font-semibold text-white hover:bg-[#1C375B]"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
      </main>
    </div>
  );
}