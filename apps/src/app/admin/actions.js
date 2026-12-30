"use server";

import { randomUUID } from "node:crypto";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { getAuth } from "@/lib/auth.mjs";
import { getPrisma } from "@/lib/prisma.mjs";

export async function changeAdminRole(form) {
  const session = await getAuth().api.getSession({ headers: await headers() });
  const id = form.get("id");
  const role = form.get("role");
  if (!session || typeof id !== "string" || typeof role !== "string" || !["USER", "ADMIN"].includes(role)) {
    throw new Error("Permintaan tidak valid.");
  }

  await getPrisma().$transaction(async (tx) => {
    const actor = await tx.profile.findUnique({ where: { id: session.user.id }, select: { systemRole: true } });
    if (actor?.systemRole !== "SUPER_ADMIN") throw new Error("Khusus super admin.");
    const changed = await tx.profile.updateMany({
      where: { id, NOT: [{ systemRole: "SUPER_ADMIN" }, { systemRole: role }] },
      data: { systemRole: role },
    });
    if (!changed.count) return;

    await tx.user.update({ where: { id }, data: { role: role.toLowerCase() } });
    if (role === "USER") await tx.adminPermission.deleteMany({ where: { adminId: id } });
    await tx.auditLog.create({
      data: {
        id: randomUUID(),
        actorId: session.user.id,
        action: "SET_ADMIN_ROLE",
        targetType: "Profile",
        targetId: id,
        metadata: { role },
      },
    });
  });
  revalidatePath("/admin");
}
