import "server-only";

import { betterAuth } from "better-auth";
import { prismaAdapter } from "@better-auth/prisma-adapter";
import { APIError, createAuthMiddleware, getSessionFromCtx } from "better-auth/api";
import { admin, phoneNumber } from "better-auth/plugins";
import { getPrisma } from "./prisma.mjs";
import { isNormalizedIndonesianPhoneNumber } from "./phone.mjs";
import { applyLocalTestCode, getWhatsAppOtpOptions } from "./whatsapp-otp.mjs";

let auth;

async function syncVerifiedProfile(phoneNumber, user) {
  const accountType = normalizeAccountType(user.accountType).toUpperCase();
  await getPrisma().profile.upsert({
    where: { id: user.id },
    create: {
      id: user.id,
      fullName: user.name,
      email: user.email,
      phone: phoneNumber,
      accountType,
      acceptedTermsAt: user.acceptedTermsAt ?? null,
    },
    update: {
      fullName: user.name,
      email: user.email,
      phone: phoneNumber,
      accountType,
      acceptedTermsAt: user.acceptedTermsAt ?? undefined,
    },
  });
}

function normalizeAccountType(value) {
  const normalized = String(value ?? "buyer").toLowerCase();
  return ["buyer", "seller", "both"].includes(normalized) ? normalized : "buyer";
}

export function createAuth(database = getPrisma()) {
  const { BETTER_AUTH_SECRET, BETTER_AUTH_URL } = process.env;

  if (!BETTER_AUTH_URL || !BETTER_AUTH_SECRET || BETTER_AUTH_SECRET.length < 32) {
    throw new Error("Isi BETTER_AUTH_URL dan BETTER_AUTH_SECRET (minimal 32 karakter) di .env.");
  }

  return betterAuth({
    appName: "TitipAman",
    baseURL: BETTER_AUTH_URL,
    secret: BETTER_AUTH_SECRET,
    database: prismaAdapter(database, { provider: "postgresql" }),
    emailAndPassword: {
      enabled: true,
    },
    user: {
      additionalFields: {
        acceptedTermsAt: { type: "date", required: false, input: false },
        accountType: { type: "string", required: true, defaultValue: "buyer", input: true },
      },
    },
    hooks: {
      before: createAuthMiddleware(async (ctx) => {
        if (ctx.path.startsWith("/admin/")) {
          throw new APIError("FORBIDDEN", { message: "Gunakan halaman pengelolaan super admin." });
        }
        if (ctx.path === "/sign-up/email" && ctx.body.acceptTerms !== true) {
          throw new APIError("BAD_REQUEST", { message: "Setujui syarat layanan untuk mendaftar." });
        }
        if (["/update-user", "/sign-up/email"].includes(ctx.path) && "phoneNumber" in ctx.body) {
          throw new APIError("BAD_REQUEST", { message: "Verifikasi nomor melalui OTP." });
        }
        if (ctx.path === "/phone-number/verify" && ctx.body.updatePhoneNumber) {
          const session = await getSessionFromCtx(ctx);
          if (!session?.user.acceptedTermsAt) throw new APIError("FORBIDDEN", { message: "Setujui syarat layanan terlebih dahulu." });
        }
      }),
    },
    databaseHooks: {
      verification: { create: { before: async (row) => applyLocalTestCode(row) } },
      user: {
        create: {
          before: async (user, ctx) => ({ data: {
            ...user,
            accountType: normalizeAccountType(user.accountType),
            role: "user",
            acceptedTermsAt: ctx?.path === "/sign-up/email" && ctx.body.acceptTerms === true ? new Date() : null,
          } }),
        },
        update: {
          after: async (user, ctx) => {
            if (ctx?.path === "/update-user" && ctx.body.acceptTerms === true && user.phoneNumberVerified) {
              await syncVerifiedProfile(user.phoneNumber, user);
            }
          },
          before: async (user, ctx) => ({ data: {
            ...user,
            ...("accountType" in user && { accountType: normalizeAccountType(user.accountType) }),
            ...(ctx?.path === "/update-user" && ctx.body.acceptTerms === true && { acceptedTermsAt: new Date() }),
          } }),
        },
      },
    },
    plugins: [
      admin({ defaultRole: "user", adminRoles: ["admin"] }),
      phoneNumber({
        ...getWhatsAppOtpOptions(),
        requireVerification: true,
        phoneNumberValidator: isNormalizedIndonesianPhoneNumber,
        callbackOnVerification: async ({ phoneNumber, user }) => syncVerifiedProfile(phoneNumber, user),
      }),
    ],
    account: { encryptOAuthTokens: true },
  });
}

export function getAuth() {
  auth ??= createAuth();
  return auth;
}
