'use client';

import { useState, useRef, useEffect } from 'react';
import {
  MessageSquare,
  Image as ImageIcon,
  Check,
  AlertTriangle,
  Clock,
  Copy,
  Package,
  Truck,
  MapPin,
} from 'lucide-react';

const EVIDENCE_FILES = [
  { id: 1, name: 'chat-raka.png', type: 'chat', statusLabel: 'Chat terbaca' },
  { id: 2, name: 'switch-depan.jpg', type: 'image', statusLabel: 'Foto terbaca' },
  { id: 3, name: 'switch-layar.jpg', type: 'image', statusLabel: 'Foto terbaca' },
];

const RISK_CHECKS = [
  { id: 1, label: 'Rekening penjual', status: 'safe', badgeText: 'Aman' },
  { id: 2, label: 'Nomor HP', status: 'safe', badgeText: 'Aman' },
  { id: 3, label: 'Foto barang', status: 'warning', badgeText: 'Perlu dicek' },
];

const VIRTUAL_ACCOUNT = {
  bankName: 'Bank Mandiri',
  number: '8808 0812 3456 7890',
  statusLabel: 'Menunggu bayar',
};

const SHIPMENT_STEPS = [
  { id: 'packed', label: 'Dikemas', icon: 'package', completed: true },
  { id: 'shipped', label: 'Dikirim', icon: 'truck', completed: true },
  { id: 'delivered', label: 'Tiba', icon: 'pin', completed: false },
];

const BADGE_VARIANTS = {
  safe: {
    className: 'bg-[#E3EEFD] text-[#0D59C4]',
    Icon: Check,
  },
  warning: {
    className: 'bg-[#FEE8E3] text-[#C83E2B]',
    Icon: AlertTriangle,
  },
  pending: {
    className: 'bg-[#FCD34D] text-[#0F1F3A]',
    Icon: Clock,
  },
};

const CARD_VARIANTS = {
  white: {
    surface: 'bg-white border border-[#E5ECF5] shadow-[0_2px_12px_rgba(15,31,58,0.03)]',
    step: 'text-[#0066D6]',
    title: 'text-[#0F1F3A]',
    description: 'text-[#5A6B82]',
  },
  yellow: {
    surface: 'bg-[#FEF2C4] border border-[#F7E5A1]',
    step: 'text-[#0066D6]',
    title: 'text-[#0F1F3A]',
    description: 'text-[#4D5562]',
  },
  navy: {
    surface: 'bg-[#0E3262] border border-[#0E3262]',
    step: 'text-[#FCD34D]',
    title: 'text-white',
    description: 'text-[#9DB5D4]',
  },
  blue: {
    surface: 'bg-[#EBF3FE] border border-[#DAE7FA]',
    step: 'text-[#0066D6]',
    title: 'text-[#0F1F3A]',
    description: 'text-[#5A6B82]',
  },
};

const STEP_ICONS = {
  package: Package,
  truck: Truck,
  pin: MapPin,
};

function StatusBadge({ variant = 'safe', label }) {
  const { className, Icon } = BADGE_VARIANTS[variant] || BADGE_VARIANTS.safe;

  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold leading-none ${className}`}
    >
      <Icon className="h-3 w-3" strokeWidth={2.2} />
      <span>{label}</span>
    </span>
  );
}

function StepCard({ step, title, description, variant = 'white', className = '', children }) {
  const theme = CARD_VARIANTS[variant] || CARD_VARIANTS.white;

  return (
    <article className={`flex h-full flex-col rounded-3xl p-6 sm:p-8 ${theme.surface} ${className}`}>
      <span className={`text-4xl font-extrabold leading-none tracking-tight ${theme.step}`}>
        {step}
      </span>
      <h3 className={`mt-4 text-xl font-bold leading-snug tracking-tight sm:text-2xl ${theme.title}`}>
        {title}
      </h3>
      <p className={`mt-2.5 text-sm leading-relaxed ${theme.description}`}>
        {description}
      </p>
      <div className="mt-auto pt-6">{children}</div>
    </article>
  );
}

export default function HowItWorksPage() {
  const [copied, setCopied] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const timeoutRef = useRef(null);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);

  async function handleCopyVA() {
    const cleanValue = VIRTUAL_ACCOUNT.number.replace(/\s+/g, '');

    try {
      await navigator.clipboard.writeText(cleanValue);
      setCopied(true);

      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      timeoutRef.current = setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.error('Gagal menyalin nomor VA:', error);
    }
  }

  return (
    <section id="cara-kerja" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
      <div className="mb-8 sm:mb-10">
        <p className="mb-3 text-xs font-bold uppercase tracking-[0.18em] text-[#0066D6]">
          Cara kerja
        </p>
        <h2 className="max-w-2xl text-3xl font-extrabold leading-[1.08] tracking-tight text-[#0F1F3A] sm:text-4xl lg:text-[42px]">
          Empat langkah dari chat sampai barang sampai.
        </h2>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-12">
        {/* Kartu 01 */}
        <StepCard
            step="01"
            title="Unggah chat dan foto barang"
            description="Tangkapan layar negosiasi dan foto barang dibaca asisten. Harga, kondisi yang dijanjikan, nomor HP, dan rekening penjual jadi kontrak digital."
            variant="white"
            className="md:col-span-7"
        >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {EVIDENCE_FILES.map((item) => {
                const Icon = item.type === 'chat' ? MessageSquare : ImageIcon;

                return (
                  <div key={item.id} className="flex min-w-0 flex-col rounded-2xl bg-[#F4F7FC] p-3.5">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#E4EEFB] text-[#0066D6]">
                      <Icon className="h-4 w-4" strokeWidth={2} />
                    </div>
                    <p className="mt-3 truncate text-xs font-bold text-[#0F1F3A]">{item.name}</p>
                    <span className="mt-0.5 text-[11px] font-medium text-[#0066D6]">
                      {item.statusLabel}
                    </span>
                  </div>
                );
              })}
            </div>
        </StepCard>

        {/* Kartu 02 */}
        <StepCard
            step="02"
            title="Audit risiko otomatis"
            description="Sebelum link bayar dibuat, rekening, nomor HP, dan foto barang diperiksa."
            variant="yellow"
            className="md:col-span-5"
        >
            <ul className="flex flex-col gap-2.5">
              {RISK_CHECKS.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-xl bg-white px-4 py-2.5"
                >
                  <span className="text-xs font-semibold text-[#0F1F3A]">{item.label}</span>
                  <StatusBadge variant={item.status} label={item.badgeText} />
                </li>
              ))}
            </ul>
        </StepCard>

        {/* Kartu 03 */}
        <StepCard
            step="03"
            title="Bayar ke rekening virtual"
            description="Dana masuk ke rekening penahan, bukan ke penjual."
            variant="navy"
            className="md:col-span-5"
        >
            <div className="rounded-2xl bg-[#0A2346] p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-medium text-[#9DB5D4]">
                  Virtual Account - {VIRTUAL_ACCOUNT.bankName}
                </span>
                <StatusBadge variant="pending" label={VIRTUAL_ACCOUNT.statusLabel} />
              </div>

              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                <span className="text-lg font-bold tracking-wide text-white tabular-nums sm:text-xl">
                  {VIRTUAL_ACCOUNT.number}
                </span>
                <button
                  type="button"
                  onClick={handleCopyVA}
                  aria-label={copied ? 'Nomor virtual account tersalin' : 'Salin nomor virtual account'}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#FCD34D] transition hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-[#FCD34D]/60"
                >
                  {copied ? (
                    <Check className="h-4 w-4 text-emerald-300" strokeWidth={2.5} />
                  ) : (
                    <Copy className="h-4 w-4" strokeWidth={2} />
                  )}
                </button>
              </div>
            </div>
        </StepCard>

        {/* Kartu 04 */}
        <StepCard
            step="04"
            title="Terima, cek, lalu konfirmasi"
            description="Resi dipantau berkala. Kalau barang sesuai chat, tekan konfirmasi. Dana cair hanya setelah itu."
            variant="blue"
            className="md:col-span-7"
        >
            <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start">
                {SHIPMENT_STEPS.map((step, index) => {
                  const Icon = STEP_ICONS[step.icon] || Package;
                  const isLast = index === SHIPMENT_STEPS.length - 1;

                  return (
                    <div key={step.id} className="flex items-start">
                      <div className="flex w-14 flex-col items-center">
                        <div
                          className={`flex h-10 w-10 items-center justify-center rounded-xl transition ${
                            step.completed
                              ? 'bg-[#0B5ED7] text-white shadow-sm'
                              : 'border border-[#DCE6F5] bg-white text-[#64748B]'
                          }`}
                        >
                          <Icon className="h-[18px] w-[18px]" strokeWidth={2} />
                        </div>
                        <span
                          className={`mt-2 text-center text-[11px] leading-none ${
                            step.completed ? 'font-semibold text-[#0F1F3A]' : 'font-medium text-[#5A6B82]'
                          }`}
                        >
                          {step.label}
                        </span>
                      </div>

                      {!isLast && (
                        <div className="flex h-10 items-center px-1">
                          <div
                            className={`h-[2px] w-6 rounded-full sm:w-9 ${
                              step.completed ? 'bg-[#0B5ED7]' : 'bg-[#CBD8EC]'
                            }`}
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => setConfirmed(true)}
                disabled={confirmed}
                className={`inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-full px-5 py-3 text-xs font-semibold text-white transition sm:w-auto sm:py-2.5 sm:text-sm ${
                  confirmed
                    ? 'cursor-default bg-emerald-700'
                    : 'cursor-pointer bg-[#0F233F] hover:bg-[#19355D] active:scale-[0.98]'
                }`}
              >
                <span>{confirmed ? 'Barang Dikonfirmasi' : 'Konfirmasi Barang Sesuai'}</span>
                <Check className="h-4 w-4" strokeWidth={2.5} />
              </button>
            </div>
        </StepCard>
      </div>
    </section>
  );
}