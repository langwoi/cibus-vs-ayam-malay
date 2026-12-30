"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { normalizeIndonesianPhoneNumber } from "@/lib/phone.mjs";

const inputStyle = "w-full rounded-lg border border-[#c9d6ce] bg-white px-3 py-2.5";

export default function CompleteProfileForm() {
  const router = useRouter();
  const params = useSearchParams();
  const { data: session, isPending } = authClient.useSession();
  const [phoneNumber, setPhoneNumber] = useState("");
  const [challenge, setChallenge] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();
    setPending(true);
    setError("");
    try {
      const fields = new FormData(event.currentTarget);
      if (!challenge) {
        if (fields.get("terms") !== "on") throw new Error("Setujui syarat layanan untuk melanjutkan.");
        const normalized = normalizeIndonesianPhoneNumber(fields.get("phone"));
        const accountType = fields.get("accountType");
        const update = await authClient.updateUser({ accountType, acceptTerms: true });
        if (update.error) throw new Error("Jenis akun gagal disimpan.");
        if (session.user.phoneNumberVerified && session.user.phoneNumber === normalized) {
          router.replace("/dashboard");
          return;
        }
        const sent = await authClient.phoneNumber.sendOtp({ phoneNumber: normalized });
        if (sent.error) throw new Error("Kode OTP gagal dikirim. Silakan coba lagi.");
        setPhoneNumber(normalized);
        setChallenge(true);
      } else {
        const result = await authClient.phoneNumber.verify({
          phoneNumber,
          code: String(fields.get("code") || "").trim(),
          updatePhoneNumber: true,
        });
        if (result.error) {
          if (result.error.code === "PHONE_NUMBER_EXIST") {
            setChallenge(false);
            throw new Error("Nomor WhatsApp sudah digunakan akun lain. Masuk ke akun tersebut atau gunakan nomor lain.");
          }
          throw new Error("Kode OTP salah atau sudah kedaluwarsa.");
        }
        router.replace("/dashboard");
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Permintaan gagal. Silakan coba lagi.");
    } finally {
      setPending(false);
    }
  }

  if (isPending) return <main className="grid grow place-items-center">Memuat profil…</main>;
  if (!session) return <main className="mx-auto max-w-md p-8">Silakan <Link href="/login" className="text-[#08794d] underline">masuk</Link> untuk melanjutkan.</main>;

  return (
    <main className="grid grow place-items-center bg-[#f4f7f4] px-4 py-12 text-[#0a2218]">
      <section className="w-full max-w-md space-y-5 rounded-2xl border border-[#dbe4dd] bg-white p-6 shadow-sm sm:p-8">
        <Link href="/" className="font-bold text-[#08794d]">TitipAman</Link>
        <h1 className="text-3xl font-semibold tracking-tight">Lengkapi profil</h1>
        <p className="text-sm text-[#475b50]">Verifikasi nomor WhatsApp sebelum menggunakan akun.</p>
        {params.get("otp") === "failed" && <p role="alert" className="text-sm text-red-700">Akun sudah dibuat, tetapi OTP gagal dikirim. Coba kirim ulang di sini; jika keluar, masuk kembali dengan email dan kata sandi untuk melanjutkan.</p>}
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        <form method="post" onSubmit={submit} className="grid gap-4">
          {!challenge ? <>
            <label className="grid gap-1 text-sm font-medium">Nomor WhatsApp
              <input className={inputStyle} name="phone" defaultValue={session.user.phoneNumber || ""} type="tel" autoComplete="tel" placeholder="08xxxxxxxxxx" required />
            </label>
            <fieldset className="grid gap-2 text-sm font-medium">
              <legend>Daftar sebagai</legend>
              {[["buyer", "Pembeli"], ["seller", "Penjual"], ["both", "Pembeli dan penjual"]].map(([value, label]) => (
                <label key={value} className="flex items-center gap-2 font-normal"><input type="radio" name="accountType" value={value} defaultChecked={(session.user.accountType || "buyer") === value} />{label}</label>
              ))}
            </fieldset>
            <label className="flex items-start gap-2 text-sm text-[#475b50]"><input type="checkbox" name="terms" required className="mt-1" /><span>Saya menyetujui syarat layanan TitipAman.</span></label>
            <button disabled={pending} className="rounded-lg bg-[#0a6845] px-4 py-2.5 font-semibold text-white disabled:opacity-60">{pending ? "Mengirim…" : "Kirim kode OTP"}</button>
          </> : <>
            <p className="text-sm">Masukkan kode verifikasi untuk {phoneNumber}.</p>
            <label className="grid gap-1 text-sm font-medium">Kode OTP WhatsApp
              <input className={inputStyle} name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" minLength={6} maxLength={6} required />
            </label>
            <button disabled={pending} className="rounded-lg bg-[#0a6845] px-4 py-2.5 font-semibold text-white disabled:opacity-60">{pending ? "Memverifikasi…" : "Verifikasi nomor"}</button>
          </>}
        </form>
      </section>
    </main>
  );
}
