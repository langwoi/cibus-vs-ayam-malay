import AuthForm from "../auth-form";
import DemoOtpHint from "../demo-otp-hint";

export const metadata = { title: "Daftar | BeRekber" };

export default function RegisterPage() {
  return (
    <>
      <DemoOtpHint />
      <AuthForm signUp />
    </>
  );
}
