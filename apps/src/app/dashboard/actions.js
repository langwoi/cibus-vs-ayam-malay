"use server";

import { randomUUID } from "node:crypto";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { getAuth } from "@/lib/auth.mjs";
import { auditComvisImage } from "@/lib/comvis.mjs";
import { getPrisma } from "@/lib/prisma.mjs";
import { normalizeIndonesianPhoneNumber } from "@/lib/phone.mjs";
import {
  createTransactionPhotoUrl,
  deleteTransactionPhoto,
  uploadTransactionPhoto,
  validateTransactionPhoto,
} from "@/lib/supabase-storage.mjs";

export async function createDashboardTransaction({
  itemName,
  price,
  participantRole,
  counterpartyPhone,
  photo = null,
}) {
  const session = await getAuth().api.getSession({ headers: await headers() });
  if (!session) return { ok: false, error: "Sesi login sudah berakhir." };

  if (
    typeof itemName !== "string" ||
    typeof price !== "string" ||
    typeof counterpartyPhone !== "string" ||
    !["BUYER", "SELLER"].includes(participantRole) ||
    (photo !== null && !(photo instanceof File))
  ) {
    return { ok: false, error: "Data transaksi tidak valid." };
  }

  const normalizedName = itemName.trim();
  if (!normalizedName || normalizedName.length > 160) {
    return {
      ok: false,
      error: "Nama barang harus diisi dan maksimal 160 karakter.",
    };
  }
  if (!/^[1-9]\d{0,17}$/.test(price)) {
    return { ok: false, error: "Nominal harus berupa angka positif." };
  }

  const prisma = getPrisma();
  const profile = await prisma.profile.upsert({
    where: { id: session.user.id },
    update:{},
    create:{
      id:session.user.id,
      email: session.user.email,
      fullName:session.user.name || session.user.email,
      phone: session.user.phone || session.user.phoneNumber || "080000000000",
      accountType:"BOTH"
    },
    select: { id: true, accountType: true, acceptedTermsAt: true },
  });
  //if (!profile || !profile.acceptedTermsAt) {
    //return { ok: false, error: "Lengkapi profil sebelum membuat transaksi." };
  //W}
  if (
    (profile.accountType === "BUYER" && participantRole !== "BUYER") ||
    (profile.accountType === "SELLER" && participantRole !== "SELLER")
  ) {
    return { ok: false, error: "Peran transaksi tidak sesuai jenis akun." };
  }

  let normalizedCounterpartyPhone;
  try {
    normalizedCounterpartyPhone = normalizeIndonesianPhoneNumber(counterpartyPhone);
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof Error
          ? error.message
          : "Nomor WhatsApp lawan transaksi tidak valid.",
    };
  }
  const counterparty = await prisma.profile.findUnique({
    where: { phone: normalizedCounterpartyPhone },
    select: { id: true, accountType: true, acceptedTermsAt: true },
  });
  const counterpartyRole = participantRole === "BUYER" ? "SELLER" : "BUYER";
  if (
    !counterparty ||
    !counterparty.acceptedTermsAt ||
    counterparty.id === profile.id ||
    (counterparty.accountType !== counterpartyRole &&
      counterparty.accountType !== "BOTH")
  ) {
    return {
      ok: false,
      error:
        "Nomor lawan transaksi harus milik akun terverifikasi dengan peran yang sesuai.",
    };
  }

  let photoType = null;
  if (photo) {
    try {
      photoType = await validateTransactionPhoto(photo);
    } catch (error) {
      return {
        ok: false,
        error:
          error instanceof Error ? error.message : "Foto tidak valid.",
      };
    }
  }

  const code = `TA-${randomUUID().replace(/-/g, "").slice(0, 12).toUpperCase()}`;
  const evidenceFolder =
    participantRole === "SELLER"
      ? "seller_condition_photo"
      : "buyer_payment_proof";
  const storagePath = photo
    ? `${profile.id}/${code}/${evidenceFolder}/${randomUUID()}.${photoType.extension}`
    : null;

  if (photo && storagePath) {
    try {
      await uploadTransactionPhoto(storagePath, photo);
    } catch (error) {
      return {
        ok: false,
        error:
          error instanceof Error
            ? error.message
            : "Foto gagal diunggah ke Supabase Storage.",
      };
    }
  }

  try {
    await prisma.transaction.create({
      data: {
        code,
        creatorId: profile.id,
        buyerId:
          participantRole === "BUYER" ? profile.id : counterparty.id,
        sellerId:
          participantRole === "SELLER" ? profile.id : counterparty.id,
        itemName: normalizedName,
        conditionNotes: "",
        completeness: "",
        price: BigInt(price),
        status: "DRAFT",
        ...(storagePath
          ? {
              evidences: {
                create: {
                  uploaderId: profile.id,
                  kind: "ITEM_PHOTO",
                  storagePath,
                },
              },
            }
          : {}),
      },
    });
  } catch (error) {
    if (storagePath) {
      try {
        await deleteTransactionPhoto(storagePath);
      } catch (cleanupError) {
        throw new AggregateError(
          [error, cleanupError],
          "Transaksi gagal dibuat dan foto unggahan tidak dapat dibersihkan.",
        );
      }
    }
    throw error;
  }

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/transaksi");
  return { ok: true, code };
}

export async function linkDraftCounterparty(code, counterpartyPhone) {
  const session = await getAuth().api.getSession({ headers: await headers() });
  if (!session) return { ok: false, error: "Sesi login sudah berakhir." };
  if (typeof code !== "string" || !code || typeof counterpartyPhone !== "string") {
    return { ok: false, error: "Data pihak transaksi tidak valid." };
  }

  let normalizedPhone;
  try {
    normalizedPhone = normalizeIndonesianPhoneNumber(counterpartyPhone);
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof Error ? error.message : "Nomor WhatsApp tidak valid.",
    };
  }

  const prisma = getPrisma();
  const transaction = await prisma.transaction.findFirst({
    where: {
      code,
      creatorId: session.user.id,
      status: "DRAFT",
    },
    select: {
      id: true,
      buyerId: true,
      sellerId: true,
    },
  });
  if (!transaction) {
    return { ok: false, error: "Draft tidak ditemukan atau tidak bisa diubah." };
  }
  const missingRole =
    transaction.buyerId === session.user.id && !transaction.sellerId
      ? "SELLER"
      : transaction.sellerId === session.user.id && !transaction.buyerId
        ? "BUYER"
        : null;
  if (!missingRole) {
    return {
      ok: false,
      error: "Pihak lawan sudah terhubung atau peran pembuat draft tidak valid.",
    };
  }

  const counterparty = await prisma.profile.findUnique({
    where: { phone: normalizedPhone },
    select: { id: true, accountType: true, acceptedTermsAt: true },
  });
  if (
    !counterparty ||
    !counterparty.acceptedTermsAt ||
    counterparty.id === session.user.id ||
    (counterparty.accountType !== missingRole &&
      counterparty.accountType !== "BOTH")
  ) {
    return {
      ok: false,
      error:
        "Nomor lawan transaksi harus milik akun terverifikasi dengan peran yang sesuai.",
    };
  }

  const updated = await prisma.transaction.updateMany({
    where: {
      id: transaction.id,
      creatorId: session.user.id,
      status: "DRAFT",
      ...(missingRole === "SELLER" ? { sellerId: null } : { buyerId: null }),
    },
    data: missingRole === "SELLER"
      ? { sellerId: counterparty.id }
      : { buyerId: counterparty.id },
  });
  if (!updated.count) {
    return {
      ok: false,
      error: "Draft berubah. Muat ulang halaman lalu coba lagi.",
    };
  }

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/transaksi");
  revalidatePath(`/dashboard/tinjau/${encodeURIComponent(code)}`);
  return { ok: true };
}

export async function uploadTransactionEvidence(code, evidenceKind, photo) {
  const session = await getAuth().api.getSession({ headers: await headers() });
  if (!session) return { ok: false, error: "Sesi login sudah berakhir." };
  if (
    typeof code !== "string" ||
    !code ||
    !["SELLER_CONDITION_PHOTO", "BUYER_PAYMENT_PROOF"].includes(evidenceKind) ||
    !(photo instanceof File)
  ) {
    return { ok: false, error: "Pilih foto verifikasi yang valid." };
  }

  const prisma = getPrisma();
  const transaction = await prisma.transaction.findFirst({
    where: {
      code,
      status: "DRAFT",
      OR: [{ sellerId: session.user.id }, { buyerId: session.user.id }],
    },
    select: {
      id: true,
      buyerId: true,
      sellerId: true,
      price: true,
      seller: {
        select: {
          bankAccounts: {
            take: 1,
            select: { holderName: true },
          },
        },
      },
    },
  });
  if (!transaction) {
    return {
      ok: false,
      error: "Draft tidak ditemukan atau akunmu bukan pihak transaksi ini.",
    };
  }
  const isAuthorizedUploader =
    evidenceKind === "SELLER_CONDITION_PHOTO"
      ? transaction.sellerId === session.user.id
      : transaction.buyerId === session.user.id;
  if (!isAuthorizedUploader) {
    return {
      ok: false,
      error:
        evidenceKind === "SELLER_CONDITION_PHOTO"
          ? "Hanya akun penjual pada transaksi ini yang dapat mengunggah foto kondisi."
          : "Hanya akun pembeli pada transaksi ini yang dapat mengunggah bukti pembayaran.",
    };
  }

  let photoType;
  try {
    photoType = await validateTransactionPhoto(photo);
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Foto tidak valid.",
    };
  }

  const storagePath = `${session.user.id}/${code}/${evidenceKind.toLowerCase()}/${randomUUID()}.${photoType.extension}`;
  let uploaded = false;
  let url;
  try {
    await uploadTransactionPhoto(storagePath, photo);
    uploaded = true;
    url = await createTransactionPhotoUrl(storagePath);
  } catch (error) {
    if (uploaded) {
      try {
        await deleteTransactionPhoto(storagePath);
      } catch (cleanupError) {
        throw new AggregateError(
          [error, cleanupError],
          "Foto gagal disimpan dan unggahan sementara tidak dapat dibersihkan.",
        );
      }
    }

    return {
      ok: false,
      error:
        error instanceof Error
          ? error.message
          : "Foto gagal diunggah ke Supabase Storage.",
    };
  }

  let evidence;
  try {
    evidence = await prisma.evidence.create({
      data: {
        transactionId: transaction.id,
        uploaderId: session.user.id,
        kind: "ITEM_PHOTO",
        storagePath,
      },
      select: { id: true },
    });
  } catch (error) {
    try {
      await deleteTransactionPhoto(storagePath);
    } catch (cleanupError) {
      throw new AggregateError(
        [error, cleanupError],
        "Bukti foto gagal disimpan dan unggahan sementara tidak dapat dibersihkan.",
      );
    }
    throw error;
  }

  let analysis = null;
  let analysisError = null;
  try {
    analysis = await auditComvisImage({
      file: photo,
      imageType:
        evidenceKind === "SELLER_CONDITION_PHOTO"
          ? "item_photo"
          : "transfer_proof",
      expectedAmount:
        evidenceKind === "BUYER_PAYMENT_PROOF"
          ? transaction.price.toString()
          : undefined,
      expectedRecipient:
        evidenceKind === "BUYER_PAYMENT_PROOF"
          ? transaction.seller?.bankAccounts[0]?.holderName
          : undefined,
      sourceRef: evidence.id,
    });
  } catch (error) {
    analysisError =
      error instanceof Error
        ? error.message
        : "Analisis computer vision gagal.";
  }

  if (analysis) {
    try {
      await prisma.evidence.update({
        where: { id: evidence.id },
        data: { analysis },
      });
    } catch (error) {
      analysisError =
        error instanceof Error
          ? `Analisis selesai, tetapi hasilnya gagal disimpan: ${error.message}`
          : "Analisis selesai, tetapi hasilnya gagal disimpan.";
    }
  }

  revalidatePath(`/dashboard/tinjau/${encodeURIComponent(code)}`);
  revalidatePath(`/dashboard/transaksi/${encodeURIComponent(code)}`);
  return {
    ok: true,
    photo: {
      id: evidence.id,
      url,
      kind: evidenceKind,
      label:
        evidenceKind === "SELLER_CONDITION_PHOTO"
          ? "Foto kondisi barang · penjual"
          : "Bukti pembayaran · pembeli",
      status: "Tersimpan",
      note: "Bukti tersimpan untuk verifikasi transaksi.",
      analysis,
      analysisError,
    },
  };
}

export async function saveDraftContract({
  code,
  itemName,
  price,
  conditionNotes,
  completeness,
}) {
  const session = await getAuth().api.getSession({ headers: await headers() });
  if (!session) return { ok: false, error: "Sesi login sudah berakhir." };
  if (
    typeof code !== "string" ||
    !code ||
    typeof itemName !== "string" ||
    typeof price !== "string" ||
    typeof conditionNotes !== "string" ||
    typeof completeness !== "string"
  ) {
    return { ok: false, error: "Data kontrak tidak valid." };
  }

  const normalizedName = itemName.trim();
  if (!normalizedName || normalizedName.length > 160) {
    return {
      ok: false,
      error: "Nama barang harus diisi dan maksimal 160 karakter.",
    };
  }
  if (!/^[1-9]\d{0,17}$/.test(price)) {
    return { ok: false, error: "Harga harus berupa angka positif." };
  }
  if (conditionNotes.length > 2000 || completeness.length > 1000) {
    return { ok: false, error: "Catatan kontrak terlalu panjang." };
  }

  const prisma = getPrisma();
  const transaction = await prisma.transaction.findFirst({
    where: {
      code,
      creatorId: session.user.id,
      status: "DRAFT",
    },
    select: { id: true, buyerId: true, sellerId: true },
  });
  if (!transaction) {
    return {
      ok: false,
      error: "Draft tidak ditemukan atau sudah tidak bisa diedit.",
    };
  }
  if (!transaction.buyerId || !transaction.sellerId) {
    return {
      ok: false,
      error: "Hubungkan akun penjual dan pembeli sebelum melanjutkan.",
    };
  }
  const [sellerEvidence, buyerEvidence] = await Promise.all([
    prisma.evidence.findFirst({
      where: {
        transactionId: transaction.id,
        uploaderId: transaction.sellerId,
        kind: "ITEM_PHOTO",
        storagePath: { contains: "/seller_condition_photo/" },
      },
      select: { id: true },
    }),
    prisma.evidence.findFirst({
      where: {
        transactionId: transaction.id,
        uploaderId: transaction.buyerId,
        kind: "ITEM_PHOTO",
        storagePath: { contains: "/buyer_payment_proof/" },
      },
      select: { id: true },
    }),
  ]);
  const hasSellerEvidence = Boolean(sellerEvidence);
  const hasBuyerEvidence = Boolean(buyerEvidence);
  if (!hasSellerEvidence || !hasBuyerEvidence) {
    return {
      ok: false,
      error: "Bukti foto kondisi penjual dan pembayaran pembeli wajib lengkap.",
    };
  }

  const updated = await prisma.transaction.updateMany({
    where: {
      id: transaction.id,
      creatorId: session.user.id,
      status: "DRAFT",
    },
    data: {
      itemName: normalizedName,
      price: BigInt(price),
      conditionNotes: conditionNotes.trim(),
      completeness: completeness.trim(),
    },
  });
  if (!updated.count) {
    return {
      ok: false,
      error: "Draft tidak ditemukan atau sudah tidak bisa diedit.",
    };
  }

  const path = `/dashboard/tinjau/${encodeURIComponent(code)}`;
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/transaksi");
  revalidatePath(path);
  return { ok: true };
}

export async function confirmDeliveredTransaction(code) {
  const session = await getAuth().api.getSession({ headers: await headers() });
  if (!session) return { ok: false, error: "Sesi login sudah berakhir." };
  if (typeof code !== "string" || !code) {
    return { ok: false, error: "Kode transaksi tidak valid." };
  }

  const updated = await getPrisma().transaction.updateMany({
    where: {
      code,
      buyerId: session.user.id,
      status: "DELIVERED",
    },
    data: {
      status: "COMPLETED",
      completedAt: new Date(),
    },
  });
  if (!updated.count) {
    return {
      ok: false,
      error: "Transaksi tidak ditemukan atau belum bisa diselesaikan.",
    };
  }

  revalidatePath("/dashboard");
  revalidatePath(`/dashboard/transaksi/${encodeURIComponent(code)}`);
  return { ok: true };
}

export async function openTransactionDispute({ code, reason, note }) {
  const session = await getAuth().api.getSession({ headers: await headers() });
  if (!session) return { ok: false, error: "Sesi login sudah berakhir." };
  if (
    typeof code !== "string" ||
    !code ||
    typeof reason !== "string" ||
    !reason.trim() ||
    typeof note !== "string" ||
    !note.trim() ||
    note.trim().length > 1000
  ) {
    return { ok: false, error: "Lengkapi alasan dan catatan sengketa." };
  }

  const prisma = getPrisma();
  const result = await prisma.$transaction(async (tx) => {
    const transaction = await tx.transaction.findFirst({
      where: {
        code,
        buyerId: session.user.id,
        status: "DELIVERED",
      },
      select: { id: true },
    });
    if (!transaction) {
      return {
        ok: false,
        error: "Transaksi tidak ditemukan atau belum bisa disengketakan.",
      };
    }

    const now = new Date();
    const updated = await tx.transaction.updateMany({
      where: {
        id: transaction.id,
        buyerId: session.user.id,
        status: "DELIVERED",
      },
      data: { status: "DISPUTED", needsReviewAt: now },
    });
    if (!updated.count) {
      return {
        ok: false,
        error: "Status transaksi berubah. Muat ulang lalu coba lagi.",
      };
    }

    await tx.dispute.create({
      data: {
        transactionId: transaction.id,
        openedById: session.user.id,
        reason: `${reason.trim()}\n${note.trim()}`,
        respondDeadline: new Date(now.getTime() + 24 * 60 * 60 * 1000),
      },
    });
    return { ok: true };
  });

  if (result.ok) {
    revalidatePath("/dashboard");
    revalidatePath(`/dashboard/transaksi/${encodeURIComponent(code)}`);
  }
  return result;
}
