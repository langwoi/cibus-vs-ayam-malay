'use client';

import { useState } from 'react';
import {
  Scan,
  Search,
  Image as ImageIcon,
  FileText,
  MessageCircle,
  CreditCard,
  Smartphone,
  AlertTriangle,
  Check,
  Clock,
  Lock,
} from 'lucide-react';

const FEATURES = [
  {
    id: 'history',
    icon: Search,
    title: 'Riwayat rekening dan nomor HP',
    description: 'Dicocokkan dengan laporan penipuan yang tercatat.',
  },
  {
    id: 'photo',
    icon: ImageIcon,
    title: 'Keaslian foto barang',
    description: 'Pencarian gambar dan metadata untuk mendeteksi foto curian.',
  },
  {
    id: 'receipt',
    icon: FileText,
    title: 'Bukti transfer',
    description: 'Mendeteksi tanda editan sebelum dianggap sah.',
  },
  {
    id: 'promise',
    icon: MessageCircle,
    title: 'Janji di chat vs barang',
    description: 'Spesifikasi awal jadi pembanding saat ada komplain.',
  },
];

const AUDIT_ROWS = [
  {
    id: 'bank',
    icon: CreditCard,
    title: 'Rekening penjual',
    description: 'Tidak ada laporan penipuan tercatat',
    status: 'safe',
    badgeLabel: 'Aman',
  },
  {
    id: 'phone',
    icon: Smartphone,
    title: 'Nomor HP penjual',
    description: 'Terdaftar, riwayat bersih',
    status: 'safe',
    badgeLabel: 'Aman',
  },
  {
    id: 'item-photo',
    icon: ImageIcon,
    title: 'Foto barang',
    description: 'Gambar yang sama muncul di 3 akun lain',
    status: 'danger',
    badgeLabel: 'Terindikasi',
  },
  {
    id: 'transfer',
    icon: FileText,
    title: 'Bukti transfer',
    description: 'Belum ada yang diunggah',
    status: 'pending',
    badgeLabel: 'Menunggu',
  },
];

const BADGE_STYLES = {
  safe: {
    className: 'bg-[#DFECFD] text-[#0D59C4]',
    Icon: Check,
  },
  danger: {
    className: 'bg-[#FDECE9] text-[#C83B2B]',
    Icon: AlertTriangle,
  },
  pending: {
    className: 'bg-[#ECEFF4] text-[#64748B]',
    Icon: Clock,
  },
};

function StatusBadge({ status = 'pending', label }) {
  const { className, Icon } = BADGE_STYLES[status] || BADGE_STYLES.pending;

  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${className}`}
    >
      <Icon className="h-3.5 w-3.5" strokeWidth={2.2} />
      {label}
    </span>
  );
}

export default function Section2() {
  return (
    <section className="relative overflow-hidden py-16 sm:py-24">
      <div className="grid min-h-[26rem] w-full grid-cols-1 items-center gap-10 rounded-t-[4rem] bg-[#082A56] px-6 py-12 sm:px-10 lg:grid-cols-2 lg:gap-14 lg:px-14 lg:py-16">
        <div className="mx-auto w-full max-w-xl lg:mx-0">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#FCD34D]">
            Pemeriksaan transaksi
          </p>
          <h2 className="mt-4 text-balance text-3xl font-extrabold leading-tight tracking-tight text-white sm:text-4xl lg:text-[42px]">
            Sebelum uang keluar, asisten memeriksa dulu.
          </h2>
        </div>

        <div className="mx-auto w-full max-w-2xl lg:mx-0 lg:justify-self-end">
          <div className="rounded-[28px] bg-white p-5 shadow-[0_24px_60px_rgba(4,14,30,0.35)] sm:p-7">
            {/* Header Kartu */}
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-extrabold text-[#0B1F3A] sm:text-[21px]">
                  Laporan pemeriksaan
                </h3>
                <p className="mt-0.5 text-xs text-[#64748B]">
                  Transaksi TA-0248 · Nintendo Switch Lite
                </p>
              </div>
              <StatusBadge status="danger" label="Perlu keputusanmu" />
            </div>

            {/* Daftar Hasil Audit */}
            <ul className="mt-6 space-y-3">
              {AUDIT_ROWS.map((row) => {
                const Icon = row.icon;
                const isDanger = row.status === 'danger';

                return (
                  <li
                    key={row.id}
                    className={`flex items-center justify-between gap-3 rounded-2xl px-4 py-3.5 ${
                      isDanger
                        ? 'border border-[#E56A54] bg-[#FFF5F3]'
                        : 'border border-transparent bg-[#F5F7FB]'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3.5">
                      <div
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                          isDanger
                            ? 'bg-[#FDE4DF] text-[#C83B2B]'
                            : 'bg-white text-[#1E293B] shadow-[0_1px_2px_rgba(15,31,58,0.06)]'
                        }`}
                      >
                        <Icon className="h-[18px] w-[18px]" strokeWidth={2} />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-[#0B1F3A]">
                          {row.title}
                        </p>
                        <p className="truncate text-xs text-[#64748B]">
                          {row.description}
                        </p>
                      </div>
                    </div>

                    <StatusBadge status={row.status} label={row.badgeLabel} />
                  </li>
                );
              })}
            </ul>

            {/* Kotak Keputusan Bawah */}
            <div className="mt-5 rounded-2xl bg-[#0F213B] p-4 sm:p-5">
              <div className="flex items-start gap-2.5">
                <Lock
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#FCD34D]"
                  strokeWidth={2.2}
                />
                <p className="text-xs leading-relaxed text-[#E2E8F0] sm:text-[13px]">
                  Link pembayaran ditahan. Kamu yang memutuskan: lanjut atau batalkan.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
