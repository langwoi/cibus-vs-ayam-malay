import DemoOtpHint from "../demo-otp-hint";
import { Suspense } from "react";
import VerifyForm from "./verify-form";

export const metadata = { title: "Verifikasi WhatsApp | TitipAman" };

export default function VerifyPage() {
  return <><DemoOtpHint /><Suspense fallback={<main className="grid grow place-items-center">Memuat verifikasi…</main>}><VerifyForm /></Suspense></>;
}
