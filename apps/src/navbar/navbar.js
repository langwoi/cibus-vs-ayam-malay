"use client";

import { useState } from "react";
import Link from "next/link";
import { authClient } from "@/lib/auth-client";

export default function Navbar() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState("");
  const { data: session } = authClient.useSession();

  async function signOut() {
    setIsSigningOut(true);
    setSignOutError("");
    try {
      const { error } = await authClient.signOut();
      if (error) setSignOutError("Gagal keluar. Silakan coba lagi.");
    } catch {
      setSignOutError("Gagal keluar. Silakan coba lagi.");
    } finally {
      setIsSigningOut(false);
    }
  }

  const outline = "rounded-full border border-[#0A2218] px-5 py-2.5 text-center font-semibold text-[#0A2218] hover:bg-[#0A2218]/5";
  const authActions = session ? (
    <>
      <span className="max-w-40 truncate font-semibold text-[#0A2218]">{session.user.name}</span>
      {session.user.role === "admin" && <Link href="/admin" className="text-sm font-semibold text-[#08794d] underline">Kelola admin</Link>}
      <button type="button" onClick={signOut} disabled={isSigningOut} className={outline}>
        {isSigningOut ? "Memproses…" : "Keluar"}
      </button>
      {signOutError && <span role="alert" className="text-sm text-red-700">{signOutError}</span>}
    </>
  ) : (
    <>
      <Link href="/login" className={outline}>Masuk</Link>
      <Link href="/register" className="rounded-full bg-[#009A5E] px-5 py-2.5 text-center font-semibold text-white hover:bg-[#00824F]">
        Daftar gratis
      </Link>
    </>
  );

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

      <div className="hidden lg:flex items-center gap-3 shrink-0 text-[15px]">
        {authActions}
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
      <div className="pt-3 flex flex-col gap-2 text-sm">
        {authActions}
      </div>
    </div>
  </nav>
    </header>
  );
}
