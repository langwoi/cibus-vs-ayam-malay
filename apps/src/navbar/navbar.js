"use client";

import { useState } from "react";

export default function Navbar() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  return (
    <header className="w-full sticky top-0 z-50">
      <div className="bg-[#063B28] text-white text-xs sm:text-sm py-2 px-4">
        <div className="max-w-7xl mx-auto flex items-center justify-center gap-2 text-center">
      <svg className="w-4 h-4 text-[#F5C542] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 14h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a9 9 0 0 1 18 0v7a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3" />
      </svg>
      <p className="leading-snug">
        Petugas bantuan siap menemani transaksimu
        <span className="mx-1 opacity-60">&middot;</span>
        <span className="opacity-90">[Isi Bagian Ini: jam layanan CS]</span>
      </p>
    </div>
  </div>

  <nav className="bg-transparent border-b border-black/20">
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-4">
      <a href="#" className="flex items-center gap-2.5 shrink-0">
        <div className="w-9 h-9 rounded-xl bg-[#009A5E] flex items-center justify-center">
          <svg className="w-5 h-5 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
            <path d="m9 12 2 2 4-4" />
          </svg>
        </div>
        <span className="text-xl font-bold tracking-tight text-[#0A2218]">BeRekber</span>
      </a>

      <ul className="hidden lg:flex items-center gap-2 xl:gap-5 text-[15px] font-medium text-[#1A2E25]">
        <li>
          <a href="#" className="px-5 py-2.5 rounded-full bg-[#0A2218] text-white">
            Beranda
          </a>
        </li>
        <li>
          <a href="#" className="px-3 py-2 rounded-full hover:bg-[#0A2218]/5 transition">
            Cara kerja
          </a>
        </li>
        <li>
          <a href="#" className="px-3 py-2 rounded-full hover:bg-[#0A2218]/5 transition">
            Keamanan
          </a>
        </li>
        <li>
          <a href="#" className="px-3 py-2 rounded-full hover:bg-[#0A2218]/5 transition">
            Kasus pakai
          </a>
        </li>
        <li>
          <a href="#" className="px-3 py-2 rounded-full hover:bg-[#0A2218]/5 transition">
            Bantuan
          </a>
        </li>
      </ul>

      <div className="hidden lg:flex items-center gap-3 shrink-0">
        <a href="#" className="px-6 py-2.5 rounded-full border border-[#0A2218] text-[#0A2218] text-[15px] font-semibold hover:bg-[#0A2218]/5 transition">
          Masuk
        </a>
        <a href="#" className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#009A5E] text-white text-[15px] font-semibold hover:bg-[#00824F] transition">
          <span>Daftar gratis</span>
          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12h14" />
            <path d="m12 5 7 7-7 7" />
          </svg>
        </a>
      </div>

      <button
        type="button"
        aria-label={isMenuOpen ? "Tutup menu" : "Buka menu"}
        aria-expanded={isMenuOpen}
        onClick={() => setIsMenuOpen((open) => !open)}
        className="lg:hidden p-2 rounded-lg text-[#0A2218] hover:bg-black/5"
      >
        <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <path d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      </button>
    </div>

    <div className={`${isMenuOpen ? "block" : "hidden"} lg:hidden px-4 pb-5 pt-2 border-t border-black/5 space-y-2 bg-[#FAF6EE]`}>
      <a href="#" className="block px-4 py-2.5 rounded-full bg-[#0A2218] text-white font-medium text-sm">Beranda</a>
      <a href="#" className="block px-4 py-2 rounded-full text-[#1A2E25] hover:bg-black/5 font-medium text-sm">Cara kerja</a>
      <a href="#" className="block px-4 py-2 rounded-full text-[#1A2E25] hover:bg-black/5 font-medium text-sm">Keamanan</a>
      <a href="#" className="block px-4 py-2 rounded-full text-[#1A2E25] hover:bg-black/5 font-medium text-sm">Kasus pakai</a>
      <a href="#" className="block px-4 py-2 rounded-full text-[#1A2E25] hover:bg-black/5 font-medium text-sm">Bantuan</a>
      <div className="pt-3 flex flex-col gap-2">
        <a href="#" className="text-center px-5 py-2.5 rounded-full border border-[#0A2218] text-[#0A2218] font-semibold text-sm">Masuk</a>
        <a href="#" className="text-center px-5 py-2.5 rounded-full bg-[#009A5E] text-white font-semibold text-sm">Daftar gratis &rarr;</a>
      </div>
    </div>
  </nav>
    </header>
  );
}
