-- One-time reconciliation for the legacy text-and-check schema. Run in one transaction.
BEGIN;
SET LOCAL lock_timeout = '5s';
-- CreateEnum
CREATE TYPE "SystemRole" AS ENUM ('USER', 'ADMIN', 'SUPER_ADMIN');

-- CreateEnum
CREATE TYPE "AccountType" AS ENUM ('BUYER', 'SELLER', 'BOTH');

-- CreateEnum
CREATE TYPE "Permission" AS ENUM ('USERS_VIEW', 'USERS_EDIT_ACCOUNT_TYPE', 'TRANSACTIONS_VIEW', 'TRANSACTIONS_REVIEW', 'DISPUTES_DECIDE', 'DISBURSEMENTS_PROCESS', 'AUDIT_VIEW');

-- CreateEnum
CREATE TYPE "TxStatus" AS ENUM ('DRAFT', 'AWAITING_AGREEMENT', 'AWAITING_PAYMENT', 'PAID_HELD', 'SHIPPED', 'DELIVERED', 'DISPUTED', 'RETURNING', 'REFUND_PENDING', 'REFUNDED', 'COMPLETED', 'CANCELLED', 'EXPIRED');

-- CreateEnum
CREATE TYPE "EvidenceKind" AS ENUM ('CHAT_SCREENSHOT', 'ITEM_PHOTO', 'SELLER_CONDITION_PHOTO', 'BUYER_PAYMENT_PROOF', 'UNBOXING_VIDEO', 'DISPUTE_PHOTO');

-- CreateEnum
CREATE TYPE "PaymentStatus" AS ENUM ('PENDING', 'PAID', 'EXPIRED', 'FAILED');

-- CreateEnum
CREATE TYPE "ShipmentDirection" AS ENUM ('OUTBOUND', 'RETURN');

-- CreateEnum
CREATE TYPE "DisputeDecision" AS ENUM ('RELEASE_TO_SELLER', 'REFUND_WITH_RETURN', 'REFUND_WITHOUT_RETURN');

-- CreateEnum
CREATE TYPE "DisbursementType" AS ENUM ('PAYOUT', 'REFUND');

-- CreateEnum
CREATE TYPE "DisbursementStatus" AS ENUM ('PENDING', 'PROCESSED');

-- DropForeignKey
ALTER TABLE "better_auth"."account" DROP CONSTRAINT "account_userId_fkey";

-- DropForeignKey
ALTER TABLE "better_auth"."session" DROP CONSTRAINT "session_userId_fkey";

-- DropForeignKey
ALTER TABLE "AdminPermission" DROP CONSTRAINT "AdminPermission_adminId_fkey";

-- DropForeignKey
ALTER TABLE "BankAccount" DROP CONSTRAINT "BankAccount_ownerId_fkey";

-- DropForeignKey
ALTER TABLE "Disbursement" DROP CONSTRAINT "Disbursement_bankAccountId_fkey";

-- DropForeignKey
ALTER TABLE "Disbursement" DROP CONSTRAINT "Disbursement_transactionId_fkey";

-- DropForeignKey
ALTER TABLE "Dispute" DROP CONSTRAINT "Dispute_transactionId_fkey";

-- DropForeignKey
ALTER TABLE "Evidence" DROP CONSTRAINT "Evidence_transactionId_fkey";

-- DropForeignKey
ALTER TABLE "Payment" DROP CONSTRAINT "Payment_transactionId_fkey";

-- DropForeignKey
ALTER TABLE "Profile" DROP CONSTRAINT "Profile_id_fkey";

-- DropForeignKey
ALTER TABLE "Shipment" DROP CONSTRAINT "Shipment_transactionId_fkey";

-- DropForeignKey
ALTER TABLE "Transaction" DROP CONSTRAINT "Transaction_buyerId_fkey";

-- DropForeignKey
ALTER TABLE "Transaction" DROP CONSTRAINT "Transaction_sellerId_fkey";

-- DropIndex
DROP INDEX "AdminPermission_adminId_idx_530179db";

-- DropIndex
DROP INDEX "BankAccount_ownerId_idx_e2d0c1ef";

-- DropIndex
DROP INDEX "Disbursement_bankAccountId_idx_868f7205";

-- DropIndex
DROP INDEX "Disbursement_transactionId_idx_d3180832";

-- DropIndex
DROP INDEX "Evidence_transactionId_idx_d3180832";

-- DropIndex
DROP INDEX "Payment_transactionId_idx_d3180832";

-- DropIndex
DROP INDEX "Shipment_transactionId_idx_d3180832";

-- DropIndex
DROP INDEX "Transaction_buyerId_idx_80be0de9";

-- DropIndex
DROP INDEX "Transaction_sellerId_idx_d71255f2";

-- These checks restrict text values to the same labels enforced by the enum types.
ALTER TABLE "AdminPermission" DROP CONSTRAINT "AdminPermission_permission_check_603a2516";
ALTER TABLE "Disbursement" DROP CONSTRAINT "Disbursement_status_check_5c9be922", DROP CONSTRAINT "Disbursement_type_check_8673b195";
ALTER TABLE "Dispute" DROP CONSTRAINT "Dispute_decision_check_a0e83666";
ALTER TABLE "Evidence" DROP CONSTRAINT "Evidence_kind_check_2982f52c";
ALTER TABLE "Payment" DROP CONSTRAINT "Payment_status_check_737acfab";
ALTER TABLE "Profile" DROP CONSTRAINT "Profile_accountType_check_48a9d67c", DROP CONSTRAINT "Profile_systemRole_check_9081caa3";
ALTER TABLE "Shipment" DROP CONSTRAINT "Shipment_direction_check_8c0f2fab";
ALTER TABLE "Transaction" DROP CONSTRAINT "Transaction_status_check_63d28723";
-- The partial index has a text predicate and must be recreated for the enum.
DROP INDEX "one_super_admin_446a3368";
ALTER TABLE "AdminPermission" ALTER COLUMN "permission" TYPE "Permission" USING "permission"::"Permission";
ALTER TABLE "Disbursement" ALTER COLUMN "status" DROP DEFAULT, ALTER COLUMN "status" TYPE "DisbursementStatus" USING "status"::"DisbursementStatus", ALTER COLUMN "status" SET DEFAULT 'PENDING', ALTER COLUMN "type" TYPE "DisbursementType" USING "type"::"DisbursementType";
ALTER TABLE "Dispute" ALTER COLUMN "decision" TYPE "DisputeDecision" USING "decision"::"DisputeDecision";
ALTER TABLE "Evidence" ALTER COLUMN "kind" TYPE "EvidenceKind" USING "kind"::"EvidenceKind";
ALTER TABLE "Payment" ALTER COLUMN "status" DROP DEFAULT, ALTER COLUMN "status" TYPE "PaymentStatus" USING "status"::"PaymentStatus", ALTER COLUMN "status" SET DEFAULT 'PENDING';
ALTER TABLE "Profile" ALTER COLUMN "accountType" TYPE "AccountType" USING "accountType"::"AccountType", ALTER COLUMN "systemRole" DROP DEFAULT, ALTER COLUMN "systemRole" TYPE "SystemRole" USING "systemRole"::"SystemRole", ALTER COLUMN "systemRole" SET DEFAULT 'USER';
CREATE UNIQUE INDEX "one_super_admin" ON "Profile"("systemRole") WHERE "systemRole" = 'SUPER_ADMIN';
ALTER TABLE "Shipment" ALTER COLUMN "direction" TYPE "ShipmentDirection" USING "direction"::"ShipmentDirection";
ALTER TABLE "Transaction" ALTER COLUMN "status" DROP DEFAULT, ALTER COLUMN "status" TYPE "TxStatus" USING "status"::"TxStatus", ALTER COLUMN "status" SET DEFAULT 'DRAFT';
ALTER TABLE "AuditLog" ALTER COLUMN "metadata" TYPE JSONB USING "metadata"::jsonb;
ALTER TABLE "better_auth"."user" ALTER COLUMN "emailVerified" SET DEFAULT false, ALTER COLUMN "updatedAt" DROP DEFAULT;
-- AddForeignKey
ALTER TABLE "better_auth"."session" ADD CONSTRAINT "session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "better_auth"."user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "better_auth"."account" ADD CONSTRAINT "account_userId_fkey" FOREIGN KEY ("userId") REFERENCES "better_auth"."user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Profile" ADD CONSTRAINT "Profile_id_fkey" FOREIGN KEY ("id") REFERENCES "better_auth"."user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AdminPermission" ADD CONSTRAINT "AdminPermission_adminId_fkey" FOREIGN KEY ("adminId") REFERENCES "Profile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BankAccount" ADD CONSTRAINT "BankAccount_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "Profile"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Transaction" ADD CONSTRAINT "Transaction_buyerId_fkey" FOREIGN KEY ("buyerId") REFERENCES "Profile"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Transaction" ADD CONSTRAINT "Transaction_sellerId_fkey" FOREIGN KEY ("sellerId") REFERENCES "Profile"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Evidence" ADD CONSTRAINT "Evidence_transactionId_fkey" FOREIGN KEY ("transactionId") REFERENCES "Transaction"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_transactionId_fkey" FOREIGN KEY ("transactionId") REFERENCES "Transaction"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Shipment" ADD CONSTRAINT "Shipment_transactionId_fkey" FOREIGN KEY ("transactionId") REFERENCES "Transaction"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Dispute" ADD CONSTRAINT "Dispute_transactionId_fkey" FOREIGN KEY ("transactionId") REFERENCES "Transaction"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Disbursement" ADD CONSTRAINT "Disbursement_transactionId_fkey" FOREIGN KEY ("transactionId") REFERENCES "Transaction"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Disbursement" ADD CONSTRAINT "Disbursement_bankAccountId_fkey" FOREIGN KEY ("bankAccountId") REFERENCES "BankAccount"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER INDEX "AuditLog_targetType_targetId_idx_7a5ee9cb" RENAME TO "AuditLog_targetType_targetId_idx";
ALTER INDEX "Transaction_buyerId_status_idx_ce94417b" RENAME TO "Transaction_buyerId_status_idx";
ALTER INDEX "Transaction_sellerId_status_idx_a31309c3" RENAME TO "Transaction_sellerId_status_idx";
ALTER TABLE "better_auth"."account" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "better_auth"."session" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "better_auth"."user" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "better_auth"."verification" ENABLE ROW LEVEL SECURITY;
COMMIT;
