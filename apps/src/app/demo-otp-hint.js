export default function DemoOtpHint() {
  if (process.env.NODE_ENV !== "development") return null;
  return <p className="p-3 text-center text-sm" role="note">
    Demo lokal gratis. Gunakan kode email {process.env.DEV_TEST_EMAIL_OTP || "000000"}. Jangan bagikan kode ini.
  </p>;
}
