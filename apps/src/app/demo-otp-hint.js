export default function DemoOtpHint() {
  if (process.env.NODE_ENV !== "development" || process.env.OTP_MODE === "fonnte") return null;
  return <p className="p-3 text-center text-sm" role="note">
    Demo lokal gratis. Gunakan nomor {process.env.DEV_TEST_PHONE || "+6280000000000"} dan kode {process.env.DEV_TEST_OTP || "000000"}. Jangan bagikan kode ini.
  </p>;
}
