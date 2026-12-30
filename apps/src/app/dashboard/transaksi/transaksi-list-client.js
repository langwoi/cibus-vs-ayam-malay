"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronRight, Menu, Package } from "lucide-react";
import DashboardNavbar from "@/navbar/dashboard-navbar";

const STATUS_LABELS = {
  DRAFT: "Draft",
  AWAITING_AGREEMENT: "Menunggu persetujuan",
  AWAITING_PAYMENT: "Menunggu pembayaran",
  PAID_HELD: "Dana ditahan",
  SHIPPED: "Dikirim",
  DELIVERED: "Barang diterima",
  DISPUTED: "Dalam mediasi",
  RETURNING: "Pengembalian",
  REFUND_PENDING: "Menunggu refund",
  REFUNDED: "Dana dikembalikan",
  COMPLETED: "Selesai",
  CANCELLED: "Dibatalkan",
  EXPIRED: "Kedaluwarsa",
};

const currency = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

function formatRupiah(amount) {
  return currency.format(BigInt(amount)).replace(/\s/g, "");
}

function getTransactionPath(transaction) {
  const path =
    transaction.status === "DRAFT"
      ? "/dashboard/tinjau"
      : "/dashboard/transaksi";
  return `${path}/${encodeURIComponent(transaction.code)}`;
}

export default function TransactionListClient({
  fullName,
  accountType,
  transactions,
}) {
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  function handleNavSelect(id) {
    if (id === "beranda") router.push("/dashboard");
    if (id === "buat") router.push("/dashboard?create=1");
    if (id === "transaksi") router.push("/dashboard/transaksi");
  }

  return (
    <div className="flex min-h-screen w-full overflow-x-hidden bg-white text-[#12233B] antialiased">
      <aside className="hidden border-r border-[#E6ECF3] lg:sticky lg:top-0 lg:block lg:h-screen lg:w-[236px] lg:shrink-0">
        <DashboardNavbar
          activeNav="transaksi"
          onSelect={handleNavSelect}
          currentUser={{ fullName, role: accountType }}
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
              currentUser={{ fullName, role: accountType }}
            />
          </aside>
        </div>
      )}

      <main className="min-w-0 flex-1 bg-[#F8FAFC] px-4 py-6 sm:px-7 lg:px-10 lg:py-8">
        <div className="mx-auto max-w-[1120px]">
          <header className="mb-6 flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Buka menu navigasi"
              className="rounded-xl border border-[#DCE4EE] bg-white p-2 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-bold tracking-[0.08em] text-[#64748B] uppercase">
                BeRekber
              </p>
              <h1 className="text-[28px] font-extrabold tracking-[-0.03em]">
                Semua transaksi
              </h1>
            </div>
            <button
              type="button"
              onClick={() => router.push("/dashboard")}
              className="hidden rounded-full border border-[#D4DCE6] bg-white px-4 py-2 text-[13px] font-semibold sm:block"
            >
              Kembali ke beranda
            </button>
          </header>

          <section className="rounded-[26px] border border-[#E2E8F0] bg-white p-4 sm:p-6">
            {transactions.length === 0 ? (
              <p className="py-12 text-center text-[14px] text-[#68798E]">
                Belum ada transaksi di database akun ini.
              </p>
            ) : (
              <ul className="divide-y divide-[#EEF2F6]">
                {transactions.map((transaction) => (
                  <li key={transaction.code}>
                    <button
                      type="button"
                      onClick={() => router.push(getTransactionPath(transaction))}
                      className="flex w-full flex-wrap items-center justify-between gap-4 rounded-xl px-2 py-4 text-left transition-colors hover:bg-[#F8FAFD]"
                    >
                      <span className="flex min-w-0 flex-1 items-center gap-3">
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#F2F5F9]">
                          <Package className="h-5 w-5" />
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate text-[14px] font-bold">
                            {transaction.itemName}
                          </span>
                          <span className="block truncate text-[12px] text-[#68798E]">
                            {transaction.code} ·{" "}
                            {transaction.counterpartyName ||
                              "Lawan transaksi belum ditentukan"}{" "}
                            · {transaction.createdLabel}
                          </span>
                        </span>
                      </span>
                      <span className="flex items-center gap-3">
                        <span className="text-right">
                          <span className="block text-[14px] font-bold tabular-nums">
                            {formatRupiah(transaction.price)}
                          </span>
                          <span className="block text-[12px] text-[#64748B]">
                            {STATUS_LABELS[transaction.status] ??
                              transaction.status}
                          </span>
                        </span>
                        <ChevronRight className="h-4 w-4 text-[#64748B]" />
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
