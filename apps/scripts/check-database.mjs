import { getPrisma } from "../src/lib/prisma.mjs";

const db = getPrisma();

try {
  await db.$queryRaw`SELECT 1 AS ok`;
  console.log("Koneksi PostgreSQL berhasil.");
} finally {
  await db.$disconnect();
}
