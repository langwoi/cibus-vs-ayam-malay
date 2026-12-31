"server-only";

export function getEmailOtpOptions() {
  return {
    otpLength: 6,
    expiresIn: 300,
    allowedAttempts: 3,
    storeOTP: "hashed",
    resendStrategy: "rotate",
    generateOTP: () => {
      if (process.env.EMAIL_OTP_MODE !== "gmail" && process.env.EMAIL_OTP_MODE !== "resend") {
        return process.env.DEV_TEST_EMAIL_OTP || "000000";
      }
      return undefined;
    },
    sendVerificationOTP: async ({ email, otp }) => {
      if (process.env.EMAIL_OTP_MODE !== "gmail" && process.env.EMAIL_OTP_MODE !== "resend") {
        console.info(`Kode OTP email untuk ${email}: ${otp}`);
        return;
      }

      if (process.env.EMAIL_OTP_MODE === "gmail") {
        const user = process.env.GMAIL_USER;
        const appPassword = process.env.GMAIL_APP_PASSWORD;
        if (!user || !appPassword) throw new Error("Pengiriman OTP Gmail belum dikonfigurasi.");

        const { default: nodemailer } = await import("nodemailer");
        const transporter = nodemailer.createTransport({
          host: "smtp.gmail.com",
          port: 465,
          secure: true,
          auth: { user, pass: appPassword },
        });
        await transporter.sendMail({
          from: `BeRekber <${user}>`,
          to: email,
          subject: "Kode verifikasi BeRekber",
          text: `Kode OTP BeRekber Anda: ${otp}. Berlaku selama 5 menit. Jangan bagikan kode ini kepada siapa pun.`,
          html: `<p>Kode OTP BeRekber Anda:</p><p style="font-size:28px;font-weight:bold;letter-spacing:6px">${otp}</p><p>Berlaku selama 5 menit. Jangan bagikan kode ini kepada siapa pun.</p>`,
        });
        return;
      }

      const apiKey = process.env.RESEND_API_KEY;
      if (!apiKey) throw new Error("Pengiriman OTP email belum dikonfigurasi.");

      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: process.env.EMAIL_FROM || "BeRekber <onboarding@resend.dev>",
          to: [email],
          subject: "Kode verifikasi BeRekber",
          text: `Kode OTP BeRekber Anda: ${otp}. Berlaku selama 5 menit. Jangan bagikan kode ini kepada siapa pun.`,
          html: `<p>Kode OTP BeRekber Anda:</p><p style="font-size:28px;font-weight:bold;letter-spacing:6px">${otp}</p><p>Berlaku selama 5 menit. Jangan bagikan kode ini kepada siapa pun.</p>`,
        }),
        signal: AbortSignal.timeout(15_000),
      });
      if (!response.ok) throw new Error("OTP email gagal dikirim.");
    },
  };
}
