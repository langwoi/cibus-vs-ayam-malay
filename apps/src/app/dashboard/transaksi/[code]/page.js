import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { getAuth } from "@/lib/auth.mjs";
import { getPrisma } from "@/lib/prisma.mjs";
import DetailRekberPage from "../../transaksi.js";

export const metadata = { title: "Detail transaksi | BeRekber" };

const ACCOUNT_TYPE_LABELS = {
  BUYER: "Pembeli",
  SELLER: "Penjual",
  BOTH: "Pembeli dan penjual",
};

function formatDateTime(date) {
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  }).format(date);
}

export default async function TransactionPage({ params }) {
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
      OR: [
        { creatorId: session.user.id },
        { buyerId: session.user.id },
        { sellerId: session.user.id },
      ],
    },
    select: {
      id: true,
      code: true,
      status: true,
      itemName: true,
      conditionNotes: true,
      completeness: true,
      price: true,
      createdAt: true,
      paidAt: true,
      shippedAt: true,
      deliveredAt: true,
      completedAt: true,
      buyerId: true,
      buyer: { select: { fullName: true } },
      seller: { select: { fullName: true } },
      payments: {
        select: { vaNumber: true, amount: true, status: true, paidAt: true },
      },
      shipments: {
        where: { direction: "OUTBOUND" },
        select: { courier: true, trackingNumber: true, createdAt: true },
      },
      dispute: {
        select: { reason: true, decision: true, createdAt: true },
      },
      evidences: { select: { id: true, kind: true, createdAt: true } },
    },
  });

  if (!transaction) notFound();

  const events = [
    {
      id: "created",
      title: "Transaksi dibuat",
      subtitle: transaction.code,
      date: transaction.createdAt,
    },
    transaction.paidAt && {
      id: "paid",
      title: "Pembayaran terverifikasi",
      subtitle: "Pembayaran tercatat di database",
      date: transaction.paidAt,
    },
    transaction.shippedAt && {
      id: "shipped",
      title: "Barang diserahkan ke kurir",
      subtitle: transaction.shipments[0]
        ? `${transaction.shipments[0].courier} · Resi ${transaction.shipments[0].trackingNumber}`
        : "Informasi pengiriman tercatat",
      date: transaction.shippedAt,
    },
    transaction.deliveredAt && {
      id: "delivered",
      title: "Barang diterima",
      subtitle: "Tercatat pada transaksi",
      date: transaction.deliveredAt,
    },
    transaction.dispute && {
      id: "dispute",
      title: "Sengketa dibuka",
      subtitle: transaction.dispute.reason,
      date: transaction.dispute.createdAt,
    },
    transaction.completedAt && {
      id: "completed",
      title: "Transaksi selesai",
      subtitle: "Status selesai tercatat",
      date: transaction.completedAt,
    },
  ]
    .filter(Boolean)
    .sort((left, right) => left.date.getTime() - right.date.getTime())
    .map((event) => ({ ...event, time: formatDateTime(event.date) }));

  const payment = transaction.payments.find(
    (item) => item.status === "PENDING" || item.status === "PAID",
  );
  const shipment = transaction.shipments[0] ?? null;

  return (
    <DetailRekberPage
      transaction={{
        id: transaction.code,
        title: transaction.itemName,
        status: transaction.status,
        amount: transaction.price.toString(),
        virtualAccount: payment?.vaNumber ?? null,
        paymentStatus: payment?.status ?? null,
        sellerName: transaction.seller?.fullName ?? null,
        buyerName: transaction.buyer?.fullName ?? null,
        courier: shipment?.courier ?? null,
        receiptNumber: shipment?.trackingNumber ?? null,
        conditionNotes: transaction.conditionNotes,
        completeness: transaction.completeness,
        disputeReason: transaction.dispute?.reason ?? null,
        disputeDecision: transaction.dispute?.decision ?? null,
        evidenceCount: transaction.evidences.length,
      }}
      timeline={events}
      isBuyer={transaction.buyerId === session.user.id}
      currentUser={{
        fullName: profile.fullName,
        role: ACCOUNT_TYPE_LABELS[profile.accountType],
      }}
    />
  );
}
