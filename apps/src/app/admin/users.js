import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getAuth } from "@/lib/auth.mjs";
import { getPrisma } from "@/lib/prisma.mjs";
import { changeAdminRole } from "./actions";

export default async function AdminUsers() {
  const session = await getAuth().api.getSession({ headers: await headers() });
  if (!session) redirect("/login");
  const prisma = getPrisma();
  const actor = await prisma.profile.findUnique({ where: { id: session.user.id }, select: { systemRole: true } });
  if (actor?.systemRole !== "SUPER_ADMIN") return <main className="p-8">Halaman ini khusus super admin.</main>;
  const users = await prisma.profile.findMany({
    where: { systemRole: { not: "SUPER_ADMIN" } },
    orderBy: { createdAt: "desc" },
    select: { id: true, fullName: true, email: true, accountType: true, systemRole: true },
  });

  return <main className="mx-auto w-full max-w-4xl p-8">
    <h1 className="text-3xl font-semibold">Kelola hak admin</h1>
    {users.length === 0 && <p className="mt-4">Belum ada profil pengguna.</p>}
    <ul className="mt-5 divide-y">
      {users.map(user => <li key={user.id} className="flex items-center justify-between gap-4 py-3">
        <div><strong>{user.fullName}</strong><p>{user.email} · {({ BUYER: "Pembeli", SELLER: "Penjual", BOTH: "Pembeli dan penjual" })[user.accountType]}</p></div>
        <form action={changeAdminRole}>
          <input type="hidden" name="id" value={user.id} />
          <button className="rounded-lg border px-4 py-2" name="role" value={user.systemRole === "ADMIN" ? "USER" : "ADMIN"}>
            {user.systemRole === "ADMIN" ? "Cabut admin" : "Jadikan admin"}
          </button>
        </form>
      </li>)}
    </ul>
  </main>;
}
