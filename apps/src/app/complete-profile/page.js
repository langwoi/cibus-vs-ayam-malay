import DemoOtpHint from "../demo-otp-hint";
import { Suspense } from "react";
import CompleteProfileForm from "./complete-form";

export const metadata = { title: "Lengkapi profil | TitipAman" };

export default function CompleteProfilePage() {
  return <><DemoOtpHint /><Suspense fallback={<main className="grid grow place-items-center">Memuat profil…</main>}><CompleteProfileForm /></Suspense></>;
}
