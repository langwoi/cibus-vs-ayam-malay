import assert from "node:assert/strict";
import { test, afterEach } from "node:test";
import { sendFonnteOtp } from "../src/lib/whatsapp-otp.mjs";

const originalFetch = globalThis.fetch;
const originalToken = process.env.FONNTE_TOKEN;
afterEach(() => {
  globalThis.fetch = originalFetch;
  if (originalToken === undefined) delete process.env.FONNTE_TOKEN;
  else process.env.FONNTE_TOKEN = originalToken;
});

test("Fonnte request is sent from server and accepts a successful response", async () => {
  process.env.FONNTE_TOKEN = "test-token";
  globalThis.fetch = async (url, options) => {
    assert.equal(url, "https://api.fonnte.com/send");
    assert.equal(options.headers.Authorization, "test-token");
    assert.equal(options.body.get("target"), "6281234567890");
    assert.match(options.body.get("message"), /123456/);
    return new Response(JSON.stringify({ status: true }), { status: 200 });
  };
  await sendFonnteOtp("+6281234567890", "123456");
});

test("missing token and failed Fonnte response are reported", async () => {
  delete process.env.FONNTE_TOKEN;
  await assert.rejects(sendFonnteOtp("+6281234567890", "123456"));
  process.env.FONNTE_TOKEN = "test-token";
  globalThis.fetch = async () => new Response(JSON.stringify({ status: false }), { status: 200 });
  await assert.rejects(sendFonnteOtp("+6281234567890", "123456"));
});
