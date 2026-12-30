"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { authClient } from "@/lib/auth-client";

const inputStyle = "w-full rounded-lg border border-[#c9d6ce] bg-white px-3 py-2.5";

export default function VerifyForm() {
  const params = useSearchParams();
  const router = useRouter();
  const flow = params.get("flow") === "update" ? "update" : "signin";
  const phoneNumber = useSyncExternalStore(
    () => () => {},
    () => window.sessionStorage.getItem("titipaman.otp.phone") || "",
    () => "",
  );
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function verify(event) {
    event.preventDefault();
    setPending(true);
    setError("");
    try {
      const code = String(new FormData(event.currentTarget).get("code") || "").trim();
      const result = await authClient.phoneNumber.verify({
        phoneNumber,
        code,
        updatePhoneNumber: flow === "update",
      });
      if (result.error) throw new Error(result.error.code === "PHONE_NUMBER_EXIST"
        ? "Nomor WhatsApp sudah digunakan akun lain. Masuk ke akun tersebut atau lengkapi profil dengan nomor lain."
        : "Kode OTP salah atau sudah kedaluwarsa.");
      window.sessionStorage.removeItem("titipaman.otp.phone");
      router.replace("/dashboard");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Verifikasi gagal. Silakan coba lagi.");
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="grid grow place-items-center bg-[#f4f7f4] px-4 py-12 text-[#0a2218]">
      <section className="w-full max-w-sm space-y-5 rounded-2xl border border-[#dbe4dd] bg-white p-6 shadow-sm sm:p-8">
        <Link href="/login" className="font-bold text-[#08794d]">TitipAman</Link>
        <h1 className="text-3xl font-semibold tracking-tight">Verifikasi WhatsApp</h1>
        <p className="text-sm text-[#475b50]">{phoneNumber ? `Masukkan kode verifikasi untuk ${phoneNumber}.` : "Mulai verifikasi dari form masuk atau daftar agar nomor tujuan OTP tersimpan."}</p>
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        {flow === "update" && <Link href="/complete-profile" className="inline-block text-sm font-semibold text-[#08794d] underline">Gunakan nomor lain</Link>}
        {phoneNumber ? <form method="post" onSubmit={verify} className="grid gap-4">
          <label className="grid gap-1 text-sm font-medium">Kode OTP WhatsApp
            <input className={inputStyle} name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" minLength={6} maxLength={6} required />
          </label>
          <button disabled={pending} className="rounded-lg bg-[#0a6845] px-4 py-2.5 font-semibold text-white disabled:opacity-60">{pending ? "Memverifikasi…" : "Verifikasi kode"}</button>
          <button type="button" disabled={pending} onClick={async () => {
            setPending(true);
            setError("");
            try {
              const result = await authClient.phoneNumber.sendOtp({ phoneNumber });
              if (result.error) throw new Error("Kode OTP gagal dikirim ulang.");
            } catch (caught) {
              setError(caught instanceof Error ? caught.message : "Kode OTP gagal dikirim ulang.");
            } finally {
              setPending(false);
            }
          }} className="text-sm font-semibold text-[#08794d] underline disabled:opacity-60">Kirim ulang kode</button>
        </form> : <Link href="/login" className="inline-block text-sm font-semibold text-[#08794d] underline">Kembali ke masuk</Link>}
      </section>
    </main>
  );
}
