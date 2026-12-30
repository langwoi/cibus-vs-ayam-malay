"use client";

import {
  Bell,
  Headphones,
  Home,
  List,
  Plus,
  ShieldCheck,
  User,
  X,
} from "lucide-react";

const NAV_ITEMS = [
  { id: "beranda", label: "Beranda", icon: Home },
  { id: "transaksi", label: "Transaksi", icon: List },
  { id: "buat", label: "Buat kesepakatan", icon: Plus },
  { id: "notifikasi", label: "Notifikasi", icon: Bell },
  { id: "bantuan", label: "Bantuan", icon: Headphones },
];

export default function DashboardNavbar({
  activeNav,
  onSelect,
  onCloseMobile,
  currentUser,
}) {
  return (
    <div className="sticky top-0 flex h-screen w-[236px] shrink-0 flex-col overflow-y-auto bg-[#F6F8FB] px-4 py-9 lg:fixed lg:left-0 lg:overflow-hidden">
      <div className="mb-7 flex items-center justify-between px-1">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0B60D5] text-white">
            <ShieldCheck className="h-5 w-5" strokeWidth={2.2} />
          </div>
          <span className="text-[21px] font-extrabold tracking-[-0.03em] text-[#0F213A]">
            BeRekber
          </span>
        </div>

        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Tutup menu"
            className="rounded-lg p-1.5 text-[#5B6B7F] hover:bg-[#E6EEF8] lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      <nav aria-label="Navigasi utama" className="space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeNav === item.id;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelect(item.id);
                if (onCloseMobile) onCloseMobile();
              }}
              aria-current={isActive ? "page" : undefined}
              className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-[13.5px] transition-colors ${
                isActive
                  ? "bg-[#DFECFC] font-semibold text-[#11243E]"
                  : "font-medium text-[#526378] hover:bg-[#EBF1F8] hover:text-[#11243E]"
              }`}
            >
              <span className="flex items-center gap-3">
                <Icon
                  className={`h-[18px] w-[18px] ${
                    isActive ? "text-[#11243E]" : "text-[#5C6D82]"
                  }`}
                  strokeWidth={isActive ? 2.1 : 1.8}
                />
                {item.label}
              </span>

            </button>
          );
        })}
      </nav>

      <div className="mt-auto space-y-4 pt-8">
        <div className="flex items-center gap-3 rounded-2xl bg-[#EBF2FC] p-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FFDA57] text-[#11243E]">
            <Headphones className="h-[19px] w-[19px]" strokeWidth={2} />
          </div>
          <div className="min-w-0">
            <p className="truncate text-[13px] font-bold text-[#12233B]">
              Petugas online
            </p>
            <p className="truncate text-[12px] text-[#5B6B7F]">
              Siap bantu sengketa
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 px-1">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#EAF0F7] text-[#1B314E]">
            <User className="h-[17px] w-[17px]" strokeWidth={2} />
          </div>
          <div className="min-w-0">
            <p className="truncate text-[13px] font-bold text-[#12233B]">
              {currentUser.fullName}
            </p>
            <p className="truncate text-[12px] text-[#64748B]">
              {currentUser.role}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
