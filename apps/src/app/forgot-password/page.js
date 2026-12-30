import { Suspense } from "react";
import DemoOtpHint from "../demo-otp-hint";
import ForgotPasswordForm from "./forgot-form";

export const metadata = { title: "Lupa kata sandi | TitipAman" };

export default function ForgotPasswordPage() {
  return <><DemoOtpHint /><Suspense fallback={<main className="grid grow place-items-center">Memuat formulir…</main>}><ForgotPasswordForm /></Suspense></>;
}
