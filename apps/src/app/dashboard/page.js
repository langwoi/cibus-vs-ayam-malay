import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getAuth } from "@/lib/auth.mjs";
import { getPrisma } from "@/lib/prisma.mjs";

export const metadata = { title: "Dashboard | TitipAman" };

export default async function DashboardPage() {
  const session = await getAuth().api.getSession({ headers: await headers() });
  if (!session) redirect("/login");
  const profile = await getPrisma().profile.findUnique({
    where: { id: session.user.id },
    select: { fullName: true, email: true, accountType: true, systemRole: true },
  });
  if (!profile || (profile.systemRole !== "SUPER_ADMIN" && !session.user.acceptedTermsAt)) redirect("/complete-profile");
  const accountType = ({ BUYER: "Pembeli", SELLER: "Penjual", BOTH: "Pembeli dan penjual" })[profile.accountType] || "Pengguna";

  return (
    <main className="mx-auto w-full max-w-6xl px-6 py-10 text-[#0a2218]">
      <p className="text-sm font-semibold text-[#08794d]">DASHBOARD</p>
      <h1 className="mt-2 text-3xl font-semibold">Halo, {profile.fullName}</h1>
      <p className="mt-2 text-[#475b50]">Akun {accountType} · {profile.email}</p>
      <section className="mt-8 rounded-2xl border border-[#dbe4dd] bg-white p-6">
        <h2 className="text-lg font-semibold">Belum ada transaksi</h2>
        <p className="mt-2 text-sm text-[#475b50]">Transaksi amanmu akan muncul di sini.</p>
      </section>
    </main>
  );
}
