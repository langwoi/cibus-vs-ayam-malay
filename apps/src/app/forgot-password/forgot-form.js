"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { normalizeIndonesianPhoneNumber } from "@/lib/phone.mjs";

const inputStyle = "w-full rounded-lg border border-[#c9d6ce] bg-white px-3 py-2.5";

export default function ForgotPasswordForm() {
  const router = useRouter();
  const [phoneNumber, setPhoneNumber] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function submit(event) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    setPending(true);
    setError("");
    setMessage("");
    try {
      if (!codeSent) {
        const normalized = normalizeIndonesianPhoneNumber(fields.get("phone"));
        const result = await authClient.phoneNumber.requestPasswordReset({ phoneNumber: normalized });
        if (result.error) throw new Error("OTP tidak dapat dikirim. Periksa nomor atau coba lagi nanti.");
        setPhoneNumber(normalized);
        setCodeSent(true);
        setMessage("Jika nomor terdaftar, kode reset sudah dikirim melalui WhatsApp.");
      } else {
        const password = String(fields.get("password") || "");
        if (password !== fields.get("confirmPassword")) throw new Error("Konfirmasi kata sandi tidak sama.");
        const result = await authClient.phoneNumber.resetPassword({
          phoneNumber,
          otp: String(fields.get("code") || "").trim(),
          newPassword: password,
        });
        if (result.error) throw new Error("Kode salah/kedaluwarsa atau reset gagal. Minta kode baru lalu coba lagi.");
        router.replace("/login?reset=success");
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Permintaan gagal. Silakan coba lagi.");
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="grid grow place-items-center bg-[#f4f7f4] px-4 py-12 text-[#0a2218]">
      <section className="w-full max-w-sm space-y-5 rounded-2xl border border-[#dbe4dd] bg-white p-6 shadow-sm sm:p-8">
        <Link href="/login" className="font-bold text-[#08794d]">Kembali ke masuk</Link>
        <h1 className="text-3xl font-semibold tracking-tight">Lupa kata sandi?</h1>
        <p className="text-sm text-[#475b50]">{codeSent ? `Masukkan kode yang dikirim ke ${phoneNumber} dan buat kata sandi baru.` : "Masukkan nomor WhatsApp terverifikasi untuk menerima kode reset."}</p>
        <p className="text-xs text-[#475b50]">Jangan bagikan OTP atau PIN kepada siapa pun.</p>
        {message && <p role="status" className="text-sm text-[#08794d]">{message}</p>}
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        <form method="post" onSubmit={submit} className="grid gap-4">
          {!codeSent ? <label className="grid gap-1 text-sm font-medium">Nomor WhatsApp
            <input className={inputStyle} name="phone" type="tel" autoComplete="tel" placeholder="08xxxxxxxxxx" required />
          </label> : <>
            <label className="grid gap-1 text-sm font-medium">Kode OTP WhatsApp
              <input className={inputStyle} name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" minLength={6} maxLength={6} required />
            </label>
            <label className="grid gap-1 text-sm font-medium">Kata sandi baru
              <input className={inputStyle} name="password" type="password" minLength={8} maxLength={128} autoComplete="new-password" required />
            </label>
            <label className="grid gap-1 text-sm font-medium">Ulangi kata sandi
              <input className={inputStyle} name="confirmPassword" type="password" minLength={8} maxLength={128} autoComplete="new-password" required />
            </label>
          </>}
          <button disabled={pending} className="rounded-lg bg-[#0a6845] px-4 py-2.5 font-semibold text-white disabled:opacity-60">
            {pending ? "Memproses…" : codeSent ? "Atur kata sandi baru" : "Kirim kode reset"}
          </button>
        </form>
        {codeSent && <button type="button" disabled={pending} onClick={async () => {
          setPending(true);
          setError("");
          setMessage("");
          try {
            const result = await authClient.phoneNumber.requestPasswordReset({ phoneNumber });
            if (result.error) throw new Error("Kode reset gagal dikirim ulang.");
            setMessage("Jika nomor terdaftar, kode reset baru sudah dikirim melalui WhatsApp.");
          } catch (caught) {
            setError(caught instanceof Error ? caught.message : "Kode reset gagal dikirim ulang.");
          } finally {
            setPending(false);
          }
        }} className="text-sm font-semibold text-[#08794d] underline disabled:opacity-60">Kirim ulang kode</button>}
      </section>
    </main>
  );
}
