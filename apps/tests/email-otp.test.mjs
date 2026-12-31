import assert from "node:assert/strict";
import { test, afterEach } from "node:test";
import { getEmailOtpOptions } from "../src/lib/email-otp.mjs";

const originalFetch = globalThis.fetch;
const originalKey = process.env.RESEND_API_KEY;
const originalMode = process.env.EMAIL_OTP_MODE;
const originalFrom = process.env.EMAIL_FROM;

afterEach(() => {
  globalThis.fetch = originalFetch;
  if (originalKey === undefined) delete process.env.RESEND_API_KEY;
  else process.env.RESEND_API_KEY = originalKey;
  if (originalMode === undefined) delete process.env.EMAIL_OTP_MODE;
  else process.env.EMAIL_OTP_MODE = originalMode;
  if (originalFrom === undefined) delete process.env.EMAIL_FROM;
  else process.env.EMAIL_FROM = originalFrom;
});

test("Resend request sends a random-looking supplied OTP to the requested Gmail", async () => {
  process.env.NODE_ENV = "production";
  process.env.EMAIL_OTP_MODE = "resend";
  process.env.RESEND_API_KEY = "test-key";
  process.env.EMAIL_FROM = "BeRekber <noreply@example.com>";

  globalThis.fetch = async (url, options) => {
    assert.equal(url, "https://api.resend.com/emails");
    assert.equal(options.headers.Authorization, "Bearer test-key");
    const body = JSON.parse(options.body);
    assert.deepEqual(body.to, ["user@gmail.com"]);
    assert.match(body.text, /482731/);
    assert.match(body.html, /482731/);
    return new Response("{}", { status: 200 });
  };

  await getEmailOtpOptions().sendVerificationOTP({
    email: "user@gmail.com",
    otp: "482731",
    type: "sign-in",
  });
});

test("missing Resend API key is rejected", async () => {
  process.env.NODE_ENV = "production";
  process.env.EMAIL_OTP_MODE = "resend";
  delete process.env.RESEND_API_KEY;
  await assert.rejects(
    getEmailOtpOptions().sendVerificationOTP({ email: "user@gmail.com", otp: "482731", type: "sign-in" }),
  );
});
