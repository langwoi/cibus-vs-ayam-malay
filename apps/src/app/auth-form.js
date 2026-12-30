"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { authClient } from "@/lib/auth-client";
import { normalizeIndonesianPhoneNumber } from "@/lib/phone.mjs";

const inputStyle = "auth-input w-full rounded-xl border border-[#d5e1f0] bg-white px-3 py-3 text-sm outline-offset-2 focus:outline-2 focus:outline-[#0874ed]";
const errorMessages = {
  INVALID_EMAIL_OR_PASSWORD: "Email atau kata sandi salah.",
  INVALID_PHONE_NUMBER_OR_PASSWORD: "Nomor HP atau kata sandi salah.",
  USER_ALREADY_EXISTS: "Email ini sudah terdaftar. Silakan masuk.",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "Email ini sudah terdaftar. Silakan masuk.",
  PHONE_NUMBER_EXIST: "Nomor WhatsApp sudah terdaftar.",
  INVALID_OTP: "Kode OTP salah.",
  OTP_EXPIRED: "Kode OTP sudah kedaluwarsa. Minta kode baru.",
  AUTH_UNAVAILABLE: "Autentikasi sedang tidak tersedia.",
};

function FormBody({ signUp }) {
  const router = useRouter();
  const params = useSearchParams();
  const [method, setMethod] = useState("email");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [otpFallback, setOtpFallback] = useState(false);
  const [success, setSuccess] = useState(params.get("reset") === "success" ? "Kata sandi berhasil diatur ulang. Silakan masuk." : "");
  const title = signUp ? "Daftar" : "Masuk";

  function friendlyError(responseError, fallback) {
    return errorMessages[responseError?.code] || fallback;
  }

  async function sendOtp(phoneNumber) {
    const { error: responseError } = await authClient.phoneNumber.sendOtp({ phoneNumber });
    if (responseError) throw new Error(friendlyError(responseError, "Kode OTP gagal dikirim."));
  }

  async function submit(event) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    setPending(true);
    setError("");
    setOtpFallback(false);
    setSuccess("");
    try {
      if (signUp) {
        const name = String(fields.get("name") || "").trim();
        const email = String(fields.get("email") || "").trim();
        const password = String(fields.get("password") || "");
        const accountType = String(fields.get("accountType") || "buyer").toLowerCase();
        if (name.length < 2) throw new Error("Masukkan nama lengkap.");
        if (fields.get("terms") !== "on") throw new Error("Setujui syarat layanan untuk melanjutkan.");
        const phoneNumber = normalizeIndonesianPhoneNumber(fields.get("phone"));
        const result = await authClient.signUp.email({ name, email, password, accountType, acceptTerms: true });
        if (result.error) throw new Error(friendlyError(result.error, "Pendaftaran gagal."));
        try {
          await sendOtp(phoneNumber);
        } catch {
          router.replace("/complete-profile?otp=failed");
          return;
        }
        window.sessionStorage.setItem("titipaman.otp.phone", phoneNumber);
        router.replace("/verify?flow=update");
        return;
      }

      if (method === "email") {
        const email = String(fields.get("identifier") || "").trim();
        const password = String(fields.get("password") || "");
        const result = await authClient.signIn.email({ email, password });
        if (result.error) throw new Error(friendlyError(result.error, "Gagal masuk."));
        router.replace("/dashboard");
      } else {
        const phoneNumber = normalizeIndonesianPhoneNumber(fields.get("identifier"));
        if (method === "phone-password") {
          const password = String(fields.get("password") || "");
          const result = await authClient.signIn.phoneNumber({ phoneNumber, password });
          if (result.error) throw new Error(friendlyError(result.error, "Gagal masuk."));
          router.replace("/dashboard");
        } else {
          try {
            await sendOtp(phoneNumber);
          } catch (caught) {
            setOtpFallback(true);
            throw caught;
          }
          window.sessionStorage.setItem("titipaman.otp.phone", phoneNumber);
          router.replace("/verify?flow=signin");
        }
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Permintaan gagal. Silakan coba lagi.");
    } finally {
      setPending(false);
    }
  }

  const inputLabel = method === "email" ? "Email" : "Nomor WhatsApp";
  const inputType = method === "email" ? "email" : "tel";

  return (
    <main className={`auth-shell grow text-[#102744] ${signUp ? "auth-register" : "auth-login"}`}>
      <aside className="auth-welcome">
        <Link href="/" className="auth-brand"><span className="auth-mark">✓</span>TitipAman</Link>
        <div className="welcome-copy"><span className="trust-pill">♙&nbsp; Ruang transaksi</span><h2>{signUp ? "Mulai transaksi dengan lebih tenang." : "Selamat datang kembali."}</h2>
        <p className="welcome-foot">Dana ditahan sampai pembeli menyelesaikan pemeriksaan barang.</p></div>
        <p className="welcome-foot">Jangan transfer langsung ke penjual. Jangan bagikan OTP atau PIN.</p>
      </aside>
      <section aria-labelledby="auth-title" className="auth-center">
        <nav className="auth-nav"><Link href="/">← Kembali ke beranda</Link><span>{signUp ? "Sudah punya akun?" : "Belum punya akun?"} <Link className="nav-pill" href={signUp ? "/login" : "/register"}>{signUp ? "Masuk" : "Daftar"}</Link></span></nav>
        <div className="auth-card">
        <h1 id="auth-title">{signUp ? "Buat akun gratis" : "Masuk"}</h1>
        <p className="auth-subtitle">{signUp ? "Satu akun untuk membeli dan menjual dengan rekber." : "Lanjutkan transaksi atau cek status rekber yang sedang berjalan."}</p>
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        {otpFallback && <button type="button" onClick={() => { setMethod("phone-password"); setError("Masuk dengan kata sandi nomor HP sebagai gantinya."); }} className="text-left text-sm font-semibold text-[#08794d] underline">Masuk dengan kata sandi</button>}
        {success && <p role="status" className="text-sm text-[#08794d]">{success}</p>}

        <>
            {!signUp && <div className="grid grid-cols-3 gap-1 rounded-xl bg-[#edf3fb] p-1 text-xs font-semibold sm:text-sm" aria-label="Metode masuk">
              <button type="button" onClick={() => setMethod("email")} className={`rounded-lg border px-2 py-2 ${method === "email" ? "border-[#08794d] bg-[#e9f5ee]" : "border-[#c9d6ce]"}`}>Email</button>
              <button type="button" onClick={() => setMethod("phone-password")} className={`rounded-lg border px-2 py-2 ${method === "phone-password" ? "border-[#08794d] bg-[#e9f5ee]" : "border-[#c9d6ce]"}`}>HP + sandi</button>
              <button type="button" onClick={() => setMethod("whatsapp-otp")} className={`rounded-lg border px-2 py-2 ${method === "whatsapp-otp" ? "border-[#08794d] bg-[#e9f5ee]" : "border-[#c9d6ce]"}`}>OTP WhatsApp</button>
            </div>}
            <form method="post" onSubmit={submit}>
              <fieldset disabled={pending} className="grid gap-4">
                {signUp && <label className="grid gap-1 text-sm font-medium">Nama lengkap
                  <input className={inputStyle} name="name" autoComplete="name" minLength={2} required />
                </label>}
                {signUp && <label className="grid gap-1 text-sm font-medium">Nomor WhatsApp
                  <input className={inputStyle} name="phone" type="tel" autoComplete="tel" placeholder="08xxxxxxxxxx" required />
                </label>}
                <label className="grid gap-1 text-sm font-medium">{signUp ? "Email" : inputLabel}
                  <input className={inputStyle} name={signUp ? "email" : "identifier"} type={signUp ? "email" : inputType} autoComplete={signUp || method === "email" ? "email" : "tel"} required />
                </label>
                {signUp && <fieldset className="grid gap-2 text-sm font-medium">
                  <legend>Saya terutama akan</legend>
                  <div className="grid grid-cols-3 gap-1 rounded-xl bg-[#edf3fb] p-1">
                  {[["buyer", "Pembeli"], ["seller", "Penjual"], ["both", "Pembeli dan penjual"]].map(([value, label]) => (
                    <label key={value} className="flex justify-center rounded-lg px-1 py-2 text-center text-xs font-semibold has-checked:bg-[#102744] has-checked:text-white"><input className="sr-only" type="radio" name="accountType" value={value} defaultChecked={value === "buyer"} />{label}</label>
                  ))}
                  </div>
                </fieldset>}
                {(signUp || method !== "whatsapp-otp") && <label className="grid gap-1 text-sm font-medium">Kata sandi
                  <input className={inputStyle} name="password" type="password" autoComplete={signUp ? "new-password" : "current-password"} minLength={signUp ? 8 : undefined} maxLength={128} required />
                  {signUp && <span className="text-xs font-normal text-[#475b50]">Minimal 8 karakter.</span>}
                </label>}
                {signUp && <label className="flex items-start gap-2 text-sm font-normal text-[#475b50]">
                  <input className="mt-1" type="checkbox" name="terms" required />
                  <span>Saya menyetujui syarat layanan TitipAman.</span>
                </label>}
                <button type="submit" className="auth-primary rounded-full bg-[#0874ed] px-4 py-3 font-semibold text-white hover:bg-[#0565d2] disabled:opacity-60">
                  {pending ? "Memproses…" : signUp ? "Daftar dan verifikasi WhatsApp" : method === "whatsapp-otp" ? "Kirim kode OTP" : title}
                </button>
              </fieldset>
            </form>
        </>

        {!signUp && method === "email" && <p className="text-sm"><Link href="/forgot-password" className="font-semibold text-[#08794d] underline">Lupa kata sandi?</Link></p>}
        <p className="text-sm text-[#475b50]">
          {signUp ? "Sudah punya akun?" : "Belum punya akun?"}{" "}
          <Link className="font-semibold text-[#08794d] underline" href={signUp ? "/login" : "/register"}>{signUp ? "Masuk" : "Daftar"}</Link>
        </p>
        </div>
        <footer className="auth-copyright">© 2026 TitipAman · Prototype desain</footer>
      </section>
      {signUp && <aside className="auth-steps"><span className="steps-pill">Mulai dalam 3 langkah</span><h2>Daftar untuk mulai bertransaksi.</h2>{[["1","Verifikasi nomor WhatsApp","Kode dikirim ke nomormu."],["2","Isi kontrak transaksi manual","Unggah bukti chat dan foto barang."],["3","Bayar ke rekening virtual","Dana ditahan sampai transaksi selesai."]].map(([number,title,detail])=><div className="step-card" key={number}><b>{number}</b><span><strong>{title}</strong><small>{detail}</small></span></div>)}</aside>}
    </main>
  );
}

export default function AuthForm({ signUp = false }) {
  return <Suspense fallback={<main className="grid grow place-items-center">Memuat formulir…</main>}><FormBody signUp={signUp} /></Suspense>;
}
