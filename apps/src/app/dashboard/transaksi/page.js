import { Suspense } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getAuth } from "@/lib/auth.mjs";
import { getPrisma } from "@/lib/prisma.mjs";
import TransactionListClient from "./transaksi-list-client.js";
import { TransactionsLoadingSkeleton } from "../loading-skeletons.js";

export const metadata = { title: "Transaksi | BeRekber" };

const ACCOUNT_TYPE_LABELS = {
  BUYER: "Pembeli",
  SELLER: "Penjual",
  BOTH: "Pembeli dan penjual",
};

export default function TransactionsPage() {
  return (
    <Suspense fallback={<TransactionsLoadingSkeleton />}>
      <TransactionsContent />
    </Suspense>
  );
}

async function TransactionsContent() {
  const session = await getAuth().api.getSession({ headers: await headers() });
  if (!session) redirect("/login");

  const prisma = getPrisma();
  const profile = await prisma.profile.findUnique({
    where: { id: session.user.id },
    select: { id: true, fullName: true, accountType: true, systemRole: true },
  });
  if (
    !profile ||
    (profile.systemRole !== "SUPER_ADMIN" && !session.user.acceptedTermsAt)
  ) {
    redirect("/complete-profile");
  }

  const records = await prisma.transaction.findMany({
    where: {
      OR: [
        { creatorId: profile.id },
        { buyerId: profile.id },
        { sellerId: profile.id },
      ],
    },
    orderBy: { createdAt: "desc" },
    select: {
      code: true,
      itemName: true,
      status: true,
      price: true,
      createdAt: true,
      buyerId: true,
      buyer: { select: { fullName: true } },
      seller: { select: { fullName: true } },
    },
  });

  const transactions = records.map((record) => ({
    code: record.code,
    itemName: record.itemName,
    status: record.status,
    price: record.price.toString(),
    createdLabel: new Intl.DateTimeFormat("id-ID", {
      dateStyle: "medium",
      timeZone: "Asia/Jakarta",
    }).format(record.createdAt),
    counterpartyName:
      record.buyerId === profile.id
        ? record.seller?.fullName ?? null
        : record.buyer?.fullName ?? null,
  }));

  return (
    <TransactionListClient
      fullName={profile.fullName}
      accountType={ACCOUNT_TYPE_LABELS[profile.accountType]}
      transactions={transactions}
    />
  );
}
