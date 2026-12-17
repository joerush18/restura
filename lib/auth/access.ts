import { auth } from "@clerk/nextjs";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import prismadb from "@restura/lib/prismadb";
import { can as planCan } from "@restura/lib/plans/features";
import { resolveAccess, withinStaffLimit, type Access, type Permission } from "@restura/lib/team/permissions";

export type { Access, Permission };

const SEEN_EVERY_MS = 5 * 60_000;

/**
 * Who the signed-in user is in this restaurant: the owner, an active staff member, or null.
 * Cached for one request only, so a disabled member is refused on their very next action.
 */
export const getAccess = cache(async (businessId: string): Promise<Access | null> => {
  const { userId } = auth();
  if (!userId || !businessId) return null;
  const b = await prismadb.business.findUnique({ where: { id: businessId }, select: { ownerId: true, plan: true, planUntil: true } });
  if (!b) return null;
  if (b.ownerId === userId) return resolveAccess({ userId, ownerId: b.ownerId, pro: true, member: null, keeps: true });

  const member = await prismadb.staffMember.findFirst({
    where: { businessId, userId },
    select: { id: true, name: true, email: true, role: true, status: true, lastSeenAt: true, customRole: { select: { name: true, permissions: true, basedOn: true } } },
  });
  if (!member) return null;
  const pro = planCan(b, "team", new Date());
  // On Free only the first 2 staff keep access.
  let keeps = true;
  if (!pro) {
    const all = await prismadb.staffMember.findMany({ where: { businessId, status: { not: "DISABLED" } }, select: { id: true, joinedAt: true, invitedAt: true } });
    keeps = withinStaffLimit(all, false).has(member.id);
  }
  const access = resolveAccess({ userId, ownerId: b.ownerId, pro, member: { ...member, custom: member.customRole }, keeps });
  if (access && (!member.lastSeenAt || Date.now() - member.lastSeenAt.getTime() > SEEN_EVERY_MS)) {
    prismadb.staffMember.update({ where: { id: member.id }, data: { lastSeenAt: new Date() } }).catch(() => {}); // last seen is a nicety
  }
  return access;
});

export async function allowed(businessId: string, p: Permission): Promise<boolean> {
  const a = await getAccess(businessId);
  return !!a && a.permissions.includes(p);
}

/** For server actions and API routes: the person's access, or "Not allowed". */
export async function assertCan(businessId: string, p: Permission): Promise<Access> {
  const a = await getAccess(businessId);
  if (!a || !a.permissions.includes(p)) throw new Error("Not allowed");
  return a;
}

/**
 * For pages and layouts: signed-out people go to sign-in; anyone without access (or without the
 * permission) gets a 404, so it doesn't reveal the restaurant exists. "owner" means owner only.
 */
export async function requireAccess(businessId: string, p?: Permission | "owner"): Promise<Access> {
  const { userId } = auth();
  if (!userId) redirect("/sign-in");
  const a = await getAccess(businessId);
  if (!a) notFound();
  if (p === "owner" ? a.kind !== "owner" : p && !a.permissions.includes(p)) notFound();
  return a;
}
