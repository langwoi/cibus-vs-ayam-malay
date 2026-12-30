// Run only against a disposable local database with the Prisma migrations applied.
import assert from "node:assert/strict";

const databaseUrl = process.env.TEST_DATABASE_URL;
const url = databaseUrl && URL.parse(databaseUrl);
if (!url || !["localhost", "127.0.0.1", "::1"].includes(url.hostname) || !url.pathname.includes("test")) {
  throw new Error("TEST_DATABASE_URL must point to a disposable local test database.");
}
process.env.DATABASE_URL = databaseUrl;
process.env.NODE_ENV = "development";
process.env.BETTER_AUTH_URL = "http://localhost:3000";
process.env.BETTER_AUTH_SECRET = "local-test-secret-for-auth-testing-only-123456";
process.env.OTP_MODE = "local";
process.env.DEV_TEST_PHONE = "+6280000000000";
process.env.DEV_TEST_OTP = "000000";

const { getAuth } = await import("../src/lib/auth.mjs");
const { getPrisma } = await import("../src/lib/prisma.mjs");
const auth = getAuth();
const db = getPrisma();
const phoneNumber = process.env.DEV_TEST_PHONE;
const email = "auth-integration@example.test";
let createdUserId;

async function call(path, body, cookie) {
  const headers = { "content-type": "application/json", origin: process.env.BETTER_AUTH_URL };
  if (cookie) headers.cookie = cookie;
  const response = await auth.handler(new Request(`${process.env.BETTER_AUTH_URL}/api/auth${path}`, {
    method: "POST", headers, body: JSON.stringify(body),
  }));
  return { status: response.status, data: await response.json(), cookie: response.headers.get("set-cookie")?.split(";")[0] };
}

function success(result, label) {
  assert.equal(result.status, 200, `${label}: ${result.status} ${JSON.stringify(result.data)}`);
  console.log(`OK ${label}`);
}

try {
  let result = await call("/phone-number/send-otp", { phoneNumber });
  success(result, "kirim OTP untuk nomor belum terdaftar");
  result = await call("/phone-number/verify", { phoneNumber, code: "000000" });
  assert.notEqual(result.status, 200, "OTP must not create a new account");
  assert.equal(await db.user.count({ where: { phoneNumber } }), 0);
  const signup = { name: "Pengguna Uji", email, password: "testing-only-123", accountType: "both", acceptTerms: true, systemRole: "SUPER_ADMIN" };
  result = await call("/sign-up/email", { ...signup, acceptTerms: false });
  assert.notEqual(result.status, 200, "Registration without terms must fail");
  result = await call("/sign-up/email", { ...signup, role: "admin" });
  assert.notEqual(result.status, 200, "Client must not choose Better Auth role");
  result = await call("/sign-up/email", signup);
  success(result, "daftar");
  createdUserId = result.data.user.id;
  const cookie = result.cookie;
  assert.ok(cookie);
  assert.equal(await db.profile.count({ where: { email } }), 0, "No profile before phone verification");
  result = await call("/phone-number/send-otp", { phoneNumber }, cookie);
  success(result, "kirim OTP verifikasi");
  const expired = await db.verification.updateMany({ where: { identifier: `phone-number-otp-${phoneNumber}` }, data: { expiresAt: new Date(0) } });
  assert.equal(expired.count, 1, "Expected OTP challenge to exist");
  result = await call("/phone-number/verify", { phoneNumber, code: "000000", updatePhoneNumber: true }, cookie);
  assert.notEqual(result.status, 200, "Expired OTP must fail");
  result = await call("/phone-number/send-otp", { phoneNumber }, cookie);
  success(result, "kirim ulang OTP setelah kedaluwarsa");
  result = await call("/phone-number/verify", { phoneNumber, code: "111111", updatePhoneNumber: true }, cookie);
  assert.notEqual(result.status, 200, "Wrong OTP must fail");
  result = await call("/phone-number/verify", { phoneNumber, code: "000000", updatePhoneNumber: true }, cookie);
  success(result, "verifikasi nomor");
  result = await call("/phone-number/verify", { phoneNumber, code: "000000", updatePhoneNumber: true }, cookie);
  assert.notEqual(result.status, 200, "OTP reuse must fail");
  const profile = await db.profile.findUniqueOrThrow({ where: { email } });
  assert.equal(profile.accountType, "BOTH");
  assert.equal(profile.systemRole, "USER", "Client cannot choose a system role");
  assert.equal((await db.user.findUniqueOrThrow({ where: { email } })).role, "user");
  result = await call("/sign-in/email", { email, password: "testing-only-123" });
  success(result, "masuk email dan sandi");
  result = await call("/sign-in/phone-number", { phoneNumber, password: "testing-only-123" });
  success(result, "masuk nomor dan sandi");
  result = await call("/phone-number/send-otp", { phoneNumber });
  success(result, "kirim OTP masuk");
  result = await call("/phone-number/verify", { phoneNumber, code: "000000" });
  success(result, "masuk OTP");
  result = await call("/phone-number/request-password-reset", { phoneNumber });
  success(result, "kirim OTP reset");
  result = await call("/phone-number/reset-password", { phoneNumber, otp: "000000", newPassword: "testing-new-123" });
  success(result, "reset sandi");
  result = await call("/sign-in/email", { email, password: "testing-only-123" });
  assert.notEqual(result.status, 200, "Old password must fail");
  result = await call("/sign-in/email", { email, password: "testing-new-123" });
  success(result, "masuk dengan sandi baru");
  console.log("OK syarat, peran pengguna, profil terverifikasi, OTP salah, kedaluwarsa, dan pakai ulang");
} finally {
  if (createdUserId) await db.user.delete({ where: { id: createdUserId } });
  await db.$disconnect();
}
