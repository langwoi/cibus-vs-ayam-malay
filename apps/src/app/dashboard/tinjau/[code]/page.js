import { Suspense } from "react";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { getAuth } from "@/lib/auth.mjs";
import { getPrisma } from "@/lib/prisma.mjs";
import { createTransactionPhotoUrl } from "@/lib/supabase-storage.mjs";
import ReviewDraftClient from "../review-client.js";
import { ReviewDraftLoadingSkeleton } from "../../loading-skeletons.js";

export const metadata = { title: "Tinjau kontrak | BeRekber" };

const ACCOUNT_TYPE_LABELS = {
  BUYER: "Pembeli",
  SELLER: "Penjual",
  BOTH: "Pembeli dan penjual",
};

function maskPhone(phone) {
  if (!phone) return null;
  return phone.replace(/\d(?=\d{4})/g, "•");
}

function maskAccountNumber(accountNumber) {
  if (!accountNumber) return null;
  return `•••• ${accountNumber.slice(-4)}`;
}

export default function ReviewDraftPage({ params }) {
  return (
    <Suspense fallback={<ReviewDraftLoadingSkeleton />}>
      <ReviewDraftContent params={params} />
    </Suspense>
  );
}

async function ReviewDraftContent({ params }) {
  const session = await getAuth().api.getSession({ headers: await headers() });
  if (!session) redirect("/login");

  const { code } = await params;
  const prisma = getPrisma();
  const profile = await prisma.profile.findUnique({
    where: { id: session.user.id },
    select: { fullName: true, accountType: true, systemRole: true },
  });
  if (
    !profile ||
    (profile.systemRole !== "SUPER_ADMIN" && !session.user.acceptedTermsAt)
  ) {
    redirect("/complete-profile");
  }

  const transaction = await prisma.transaction.findFirst({
    where: {
      code,
      status: "DRAFT",
      OR: [
        { creatorId: session.user.id },
        { buyerId: session.user.id },
        { sellerId: session.user.id },
      ],
    },
    select: {
      code: true,
      status: true,
      creatorId: true,
      buyerId: true,
      sellerId: true,
      itemName: true,
      price: true,
      conditionNotes: true,
      completeness: true,
      seller: {
        select: {
          fullName: true,
          phone: true,
          bankAccounts: {
            take: 1,
            select: {
              bankName: true,
              accountNumber: true,
              holderName: true,
            },
          },
        },
      },
      evidences: {
        where: { kind: "ITEM_PHOTO" },
        select: {
          id: true,
          kind: true,
          uploaderId: true,
          storagePath: true,
          analysis: true,
          createdAt: true,
        },
        orderBy: { createdAt: "asc" },
      },
    },
  });
  if (!transaction) notFound();

  const photos = await Promise.all(
    transaction.evidences.map(async (evidence) => {
      const kind =
        evidence.uploaderId === transaction.sellerId &&
        evidence.storagePath.includes("/seller_condition_photo/")
        ? "SELLER_CONDITION_PHOTO"
        : evidence.uploaderId === transaction.buyerId &&
            evidence.storagePath.includes("/buyer_payment_proof/")
          ? "BUYER_PAYMENT_PROOF"
          : "ITEM_PHOTO";

      return {
        id: evidence.id,
        kind,
        label:
          kind === "SELLER_CONDITION_PHOTO"
            ? "Foto kondisi barang · penjual"
            : kind === "BUYER_PAYMENT_PROOF"
              ? "Bukti pembayaran · pembeli"
              : "Foto barang lama",
        status: "Tersimpan",
        note: "Bukti tersimpan untuk verifikasi transaksi.",
        analysis: evidence.analysis,
        url: await createTransactionPhotoUrl(evidence.storagePath),
      };
    }),
  );
  const seller = transaction.seller;
  const bankAccount = seller?.bankAccounts[0];
  const sellerLabel = seller
    ? [seller.fullName, maskPhone(seller.phone)].filter(Boolean).join(" · ")
    : "Belum ditentukan";
  const bankLabel = bankAccount
    ? `${bankAccount.bankName} ${maskAccountNumber(bankAccount.accountNumber)} a.n. ${bankAccount.holderName}`
    : "Belum ditentukan";
  const hasBuyer = Boolean(transaction.buyerId);
  const hasSeller = Boolean(transaction.sellerId);

  return (
    <ReviewDraftClient
      key={transaction.evidences
        .map(
          (evidence) =>
            `${evidence.id}:${evidence.analysis ? JSON.stringify(evidence.analysis) : ""}`,
        )
        .join("|")}
      draft={{
        id: transaction.code,
        statusText: transaction.status === "DRAFT" ? "Draft" : transaction.status,
      }}
      contract={{
        barang: transaction.itemName,
        harga: transaction.price.toString(),
        kondisi: transaction.conditionNotes,
        kelengkapan: transaction.completeness,
        penjual: sellerLabel,
        rekening: bankLabel,
      }}
      photos={photos}
      counterpartyLinked={hasBuyer && hasSeller}
      canLinkCounterparty={
        transaction.creatorId === session.user.id && hasBuyer !== hasSeller
      }
      canEditDraft={transaction.creatorId === session.user.id}
      canUploadSellerEvidence={transaction.sellerId === session.user.id}
      canUploadBuyerEvidence={transaction.buyerId === session.user.id}
      chatItems={[]}
      currentUser={{
        fullName: profile.fullName,
        role: ACCOUNT_TYPE_LABELS[profile.accountType],
      }}
    />
  );
}
