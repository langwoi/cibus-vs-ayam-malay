import { Suspense } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getAuth } from "@/lib/auth.mjs";
import { getPrisma } from "@/lib/prisma.mjs";
import DashboardClient from "./dashboard-client";
import { DashboardLoadingSkeleton } from "./loading-skeletons.js";

export const metadata = { title: "Dashboard | BeRekber" };

const HELD_STATUSES = new Set([
  "PAID_HELD",
  "SHIPPED",
  "DELIVERED",
  "DISPUTED",
  "RETURNING",
  "REFUND_PENDING",
]);
const CLOSED_STATUSES = new Set([
  "COMPLETED",
  "CANCELLED",
  "EXPIRED",
  "REFUNDED",
]);
const ACCOUNT_TYPE_LABELS = {
  BUYER: "Pembeli",
  SELLER: "Penjual",
  BOTH: "Pembeli dan penjual",
};

export default function DashboardPage({ searchParams }) {
  return (
    <Suspense fallback={<DashboardLoadingSkeleton />}>
      <DashboardContent searchParams={searchParams} />
    </Suspense>
  );
}

async function DashboardContent({ searchParams }) {
  const session = await getAuth().api.getSession({ headers: await headers() });
  if (!session) redirect("/login");

  const { create } = await searchParams;
  const prisma = getPrisma();
  const profile = await prisma.profile.findUnique({
    where: { id: session.user.id },
    select: { id: true, fullName: true, accountType: true, systemRole: true },
  });

  if (
    !profile ||
    (profile.systemRole !== "SUPER_ADMIN" && !session.user.acceptedTermsAt)
  ) {
    
  }

  const databaseTransactions = profile
  ? await prisma.transaction.findMany({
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
        status: true,
        itemName: true,
        price: true,
        createdAt: true,
        buyerId: true,
        buyer: { select: { fullName: true } },
        seller: { select: { fullName: true } },
        dispute: { select: { reason: true, decision: true } },
        payments: {
          where: { status: "PAID" },
          select: { amount: true },
        },
      },
    })
  : [];

  const transactions = databaseTransactions.map((transaction) => ({
    id: transaction.code,
    title: transaction.itemName,
    status: transaction.status,
    amount: transaction.price.toString(),
    createdLabel: new Intl.DateTimeFormat("id-ID", {
      dateStyle: "medium",
      timeZone: "Asia/Jakarta",
    }).format(transaction.createdAt),
    counterpartyName:
      transaction.buyerId === profile.id
        ? transaction.seller?.fullName ?? null
        : transaction.buyer?.fullName ?? null,
    disputeReason: transaction.dispute?.reason ?? null,
  }));

  const heldAmount = databaseTransactions.reduce((total, transaction) => {
    if (!HELD_STATUSES.has(transaction.status)) return total;
    return (
      total +
      transaction.payments.reduce((paid, payment) => paid + payment.amount, 0n)
    );
  }, 0n);
  const activeCount = databaseTransactions.filter(
    (transaction) => !CLOSED_STATUSES.has(transaction.status),
  ).length;
  const openDisputeCount = databaseTransactions.filter(
    (transaction) =>
      transaction.status === "DISPUTED" &&
      transaction.dispute &&
      transaction.dispute.decision === null,
  ).length;
  const attentionCode = databaseTransactions.find(
    (transaction) =>
      transaction.status === "DISPUTED" &&
      transaction.dispute &&
      transaction.dispute.decision === null,
  )?.code;
  const attentionTransaction = transactions.find(
    (transaction) => transaction.id === attentionCode,
  );

return (
    <DashboardClient
      openCreateModal={create === "1"}
      fullName={profile?.fullName ?? session.user.name ?? session.user.email}
      accountType={ACCOUNT_TYPE_LABELS[profile?.accountType ?? "BOTH"]}
      accountTypeCode={profile?.accountType ?? "BOTH"}
      transactions={transactions}
      summary={{
        heldAmount: heldAmount.toString(),
        activeCount,
        openDisputeCount,
      }}
      attentionTransaction={attentionTransaction ?? null}
    />
  );
}
