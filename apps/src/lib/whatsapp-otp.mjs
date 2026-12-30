import "server-only";

export function isLocalOtp(phoneNumber) {
  return process.env.NODE_ENV === "development" &&
    process.env.OTP_MODE !== "fonnte" &&
    phoneNumber === (process.env.DEV_TEST_PHONE || "+6280000000000");
}

export function applyLocalTestCode(verification) {
  const fixed = process.env.DEV_TEST_OTP || "000000";
  if (/^\d{6}$/.test(fixed) && verification.identifier.startsWith("phone-number-otp-") &&
      isLocalOtp(verification.identifier.slice("phone-number-otp-".length))) {
    return { data: { ...verification, value: verification.value.replace(/^\d{6}:/, fixed + ":") } };
  }
  if (/^\d{6}$/.test(fixed) && verification.identifier.startsWith("phone-number-reset-") &&
      isLocalOtp(verification.identifier.slice("phone-number-reset-".length))) {
    return { data: { ...verification, value: verification.value.replace(/^\d{6}:/, fixed + ":") } };
  }
}

export function getWhatsAppOtpOptions() {
  return {
    sendOTP: async ({ phoneNumber, code }) => {
      if (isLocalOtp(phoneNumber)) {
        if (process.env.NODE_ENV === "development") console.info("Kode demonstrasi lokal:", process.env.DEV_TEST_OTP || "000000");
        return;
      }
      await sendFonnteOtp(phoneNumber, code);
    },
    sendPasswordResetOTP: async ({ phoneNumber, code }) => {
      if (isLocalOtp(phoneNumber)) {
        if (process.env.NODE_ENV === "development") console.info("Kode demonstrasi lokal:", process.env.DEV_TEST_OTP || "000000");
        return;
      }
      await sendFonnteOtp(phoneNumber, code);
    },
  };
}

export async function sendFonnteOtp(phoneNumber, code) {
  const token = process.env.FONNTE_TOKEN;
  if (!token) throw new Error("Pengiriman OTP WhatsApp belum dikonfigurasi.");

  const response = await fetch("https://api.fonnte.com/send", {
    method: "POST",
    headers: { Authorization: token },
    body: new URLSearchParams({
      target: phoneNumber.replace(/^\+/, ""),
      countryCode: "0",
      message: `Kode verifikasi TitipAman Anda: ${code}. Jangan bagikan kode ini kepada siapa pun.`,
      connectOnly: "true",
    }),
    signal: AbortSignal.timeout(4_000),
    cache: "no-store",
  });
  const result = await response.json().catch(() => null);
  if (!response.ok || result?.status !== true) {
    throw new Error("OTP gagal dikirim melalui WhatsApp. Silakan masuk dengan kata sandi.");
  }
}
