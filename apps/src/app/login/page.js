import AuthForm from "../auth-form";
import DemoOtpHint from "../demo-otp-hint";

export const metadata = { title: "Masuk | BeRekber" };

export default function LoginPage() {
  return (
    <>
      <DemoOtpHint />
      <AuthForm />
    </>
  );
}
