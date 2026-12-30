import { createAuth } from "../src/lib/auth.mjs";
import { getPrisma } from "../src/lib/prisma.mjs";
import { normalizeIndonesianPhoneNumber } from "../src/lib/phone.mjs";

const { ADMIN_EMAIL, ADMIN_NAME, ADMIN_PHONE, ADMIN_PASSWORD } = process.env;
const prisma = getPrisma();

if (!ADMIN_EMAIL || !ADMIN_NAME || !ADMIN_PHONE || !ADMIN_PASSWORD || ADMIN_PASSWORD.length < 8) {
  throw new Error("Set ADMIN_EMAIL, ADMIN_NAME, ADMIN_PHONE, and ADMIN_PASSWORD (at least 8 characters) before seeding.");
}

let seedError;

try {
  await prisma.$transaction(async (tx) => {
    const phone = normalizeIndonesianPhoneNumber(ADMIN_PHONE);
    const auth = createAuth(tx);
    if (await tx.user.findUnique({ where: { email: ADMIN_EMAIL }, select: { id: true } })) {
      throw new Error("Akun dengan ADMIN_EMAIL sudah ada.");
    }
    if (await tx.profile.findUnique({ where: { email: ADMIN_EMAIL }, select: { id: true } })) {
      throw new Error("Profil dengan ADMIN_EMAIL sudah ada.");
    }
    if (await tx.profile.findFirst({ where: { systemRole: "SUPER_ADMIN" }, select: { id: true } })) {
      throw new Error("SUPER_ADMIN sudah ada. Seed tidak akan membuat super admin kedua.");
    }
    if (await tx.profile.findUnique({ where: { phone }, select: { id: true } }) ||
        await tx.user.findUnique({ where: { phoneNumber: phone }, select: { id: true } })) {
      throw new Error("ADMIN_PHONE sudah dipakai akun atau profil lain. Gunakan nomor unik.");
    }

    const result = await auth.api.signUpEmail({
      body: {
        name: ADMIN_NAME,
        email: ADMIN_EMAIL,
        password: ADMIN_PASSWORD,
        accountType: "buyer",
        acceptTerms: true,
      },
      headers: new Headers({ origin: process.env.BETTER_AUTH_URL }),
    });
    const createdUserId = result.user.id;

    await tx.user.update({
      where: { id: createdUserId },
      data: {
        emailVerified: true,
        role: "admin",
        phoneNumber: phone,
        phoneNumberVerified: true,
      },
    });
    await tx.profile.create({
      data: {
        id: createdUserId,
        fullName: ADMIN_NAME,
        email: ADMIN_EMAIL,
        phone,
        accountType: "BUYER",
        systemRole: "SUPER_ADMIN",
      },
    });
  });
  console.log(`Seeded the initial super admin account for ${ADMIN_EMAIL}.`);
} catch (error) {
  if (error instanceof Error && [
    "Akun dengan ADMIN_EMAIL sudah ada.",
    "Profil dengan ADMIN_EMAIL sudah ada.",
    "SUPER_ADMIN sudah ada. Seed tidak akan membuat super admin kedua.",
    "ADMIN_PHONE sudah dipakai akun atau profil lain. Gunakan nomor unik.",
  ].includes(error.message)) {
    seedError = error;
  } else if (error?.code === "P2002") {
    seedError = new Error("Email, nomor, atau super admin unik sudah digunakan.");
  } else {
    seedError = error;
  }
} finally {
  await prisma.$disconnect();
}

if (seedError) {
  console.error(`Seed super admin gagal: ${seedError.message}`);
  process.exitCode = 1;
}
