"use server";

import { currentUser } from "@clerk/nextjs";
import prismadb from "@restura/lib/prismadb";
import { assertCan, getAccess, type Access } from "@restura/lib/auth/access";
import { can as planCan } from "@restura/lib/plans/features";
import { BUILT_IN_ROLES, cleanPermissions, firstAllowedPath, isBuiltIn, withinStaffLimit, FREE_STAFF_LIMIT } from "@restura/lib/team/permissions";
import { canInvite, canManageMember, hashToken, maskEmail, matchInviteEmail, newInviteToken, normalEmail } from "@restura/lib/team/rules";
import { appUrl, sendStaffInvite } from "@restura/services/email.service";
import { emailConfigured } from "@restura/lib/email/provider";

type Result = { ok: true } | { ok: false; message: string };
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type MemberRow = {
  id: string;
  email: string;
  name: string | null;
  role: string;
  customRoleId: string | null;
  roleName: string;
  status: "INVITED" | "ACTIVE" | "DISABLED";
  expired: boolean;
  /** Over the Free limit: kept but can't sign in until upgrade. */
  blocked: boolean;
  invitedAt: string;
  lastSeenAt: string | null;
};
export type RoleRow = { id: string; name: string; basedOn: string; permissions: string[]; members: number };
export type TeamPage = { members: MemberRow[]; roles: RoleRow[]; pro: boolean; limit: number | null; used: number; meIsOwner: boolean; emailReady: boolean };

async function pro(businessId: string) {
  const b = await prismadb.business.findUnique({ where: { id: businessId }, select: { plan: true, planUntil: true } });
  return !!b && planCan(b, "team", new Date());
}

/** Staff who count towards the Free limit: everyone not switched off. */
const counted = (businessId: string, except?: string) =>
  prismadb.staffMember.count({ where: { businessId, status: { not: "DISABLED" }, ...(except ? { id: { not: except } } : {}) } });

async function roleFor(businessId: string, role: string, customRoleId: string | null | undefined, isPro: boolean) {
  if (isBuiltIn(role)) return { role, customRoleId: null };
  if (role !== "custom" || !customRoleId) return null;
  if (!isPro) return null;
  const r = await prismadb.staffRole.findFirst({ where: { id: customRoleId, businessId }, select: { id: true } });
  return r ? { role: "custom", customRoleId: r.id } : null;
}

const roleNameOf = (role: string, custom: { name: string } | null) => (role === "custom" ? custom?.name ?? "Custom role" : isBuiltIn(role) ? BUILT_IN_ROLES[role].name : role);

async function sendInvite(businessId: string, me: Access, memberId: string, email: string, roleName: string) {
  const t = newInviteToken();
  await prismadb.staffMember.update({ where: { id: memberId }, data: { inviteHash: t.hash, inviteExpires: t.expires, invitedAt: new Date() } });
  const link = `${appUrl()}/join/${t.token}`;
  const sent = await sendStaffInvite(businessId, email, { roleName, link, inviterName: me.kind === "owner" ? "The owner" : me.name });
  return { link, emailed: sent.ok };
}

export async function getTeam(businessId: string): Promise<TeamPage> {
  const me = await assertCan(businessId, "team.manage");
  const isPro = await pro(businessId);
  const [members, roles] = await Promise.all([
    prismadb.staffMember.findMany({ where: { businessId }, orderBy: { invitedAt: "asc" }, include: { customRole: { select: { name: true } } } }),
    prismadb.staffRole.findMany({ where: { businessId }, orderBy: { createdAt: "asc" }, include: { _count: { select: { members: true } } } }),
  ]);
  const keeps = withinStaffLimit(members.filter((m) => m.status !== "DISABLED"), isPro);
  const now = Date.now();
  return {
    members: members.map((m) => ({
      id: m.id,
      email: m.email,
      name: m.name,
      role: m.role,
      customRoleId: m.customRoleId,
      roleName: roleNameOf(m.role, m.customRole),
      status: m.status,
      expired: m.status === "INVITED" && (!m.inviteExpires || m.inviteExpires.getTime() < now),
      blocked: m.status !== "DISABLED" && !keeps.has(m.id),
      invitedAt: m.invitedAt.toISOString(),
      lastSeenAt: m.lastSeenAt?.toISOString() ?? null,
    })),
    roles: roles.map((r) => ({ id: r.id, name: r.name, basedOn: r.basedOn, permissions: r.permissions, members: r._count.members })),
    pro: isPro,
    limit: isPro ? null : FREE_STAFF_LIMIT,
    used: members.filter((m) => m.status !== "DISABLED").length,
    meIsOwner: me.kind === "owner",
    emailReady: emailConfigured(),
  };
}

export async function inviteMember(
  businessId: string,
  input: { email: string; role: string; customRoleId?: string | null },
): Promise<{ ok: true; link: string; emailed: boolean } | { ok: false; message: string }> {
  const me = await assertCan(businessId, "team.manage");
  const email = normalEmail(String(input?.email ?? "")).slice(0, 200);
  if (!EMAIL.test(email)) return { ok: false, message: "Enter a valid email address." };
  const isPro = await pro(businessId);
  const role = await roleFor(businessId, String(input?.role ?? ""), input?.customRoleId, isPro);
  if (!role) return { ok: false, message: isPro ? "Pick a role." : "Custom roles are a Pro feature." };
  if (!canManageMember(me, null, role.role)) return { ok: false, message: "Only the owner can add Admins." };

  const existing = await prismadb.staffMember.findUnique({ where: { businessId_email: { businessId, email } } });
  if (existing?.status === "ACTIVE") return { ok: false, message: "They're already on your team." };
  if (existing?.status === "DISABLED") return { ok: false, message: "They're switched off. Turn them back on instead." };
  const limit = canInvite(await counted(businessId, existing?.id), isPro);
  if (!limit.ok) return limit;

  const m = existing
    ? await prismadb.staffMember.update({ where: { id: existing.id }, data: role })
    : await prismadb.staffMember.create({ data: { businessId, email, ...role } });
  const custom = role.customRoleId ? await prismadb.staffRole.findUnique({ where: { id: role.customRoleId }, select: { name: true } }) : null;
  return { ok: true, ...(await sendInvite(businessId, me, m.id, email, roleNameOf(role.role, custom))) };
}

async function loadMember(businessId: string, memberId: string) {
  return prismadb.staffMember.findFirst({ where: { id: memberId, businessId }, include: { customRole: { select: { name: true } } } });
}

export async function resendInvite(businessId: string, memberId: string): Promise<{ ok: true; link: string; emailed: boolean } | { ok: false; message: string }> {
  const me = await assertCan(businessId, "team.manage");
  const m = await loadMember(businessId, memberId);
  if (!m || m.status !== "INVITED") return { ok: false, message: "This invite has already been used." };
  if (!canManageMember(me, { role: m.role, isOwner: false })) return { ok: false, message: "Only the owner can manage Admins." };
  return { ok: true, ...(await sendInvite(businessId, me, m.id, m.email, roleNameOf(m.role, m.customRole))) };
}

export async function setMemberRole(businessId: string, memberId: string, role: string, customRoleId?: string | null): Promise<Result> {
  const me = await assertCan(businessId, "team.manage");
  const m = await loadMember(businessId, memberId);
  if (!m) return { ok: false, message: "Not found." };
  const next = await roleFor(businessId, role, customRoleId, await pro(businessId));
  if (!next) return { ok: false, message: "Pick a role." };
  if (!canManageMember(me, { role: m.role, isOwner: false }, next.role)) return { ok: false, message: "Only the owner can manage Admins." };
  await prismadb.staffMember.update({ where: { id: m.id }, data: next });
  return { ok: true };
}

export async function setMemberStatus(businessId: string, memberId: string, status: "ACTIVE" | "DISABLED"): Promise<Result> {
  const me = await assertCan(businessId, "team.manage");
  const m = await loadMember(businessId, memberId);
  if (!m || (status !== "ACTIVE" && status !== "DISABLED")) return { ok: false, message: "Not found." };
  if (!canManageMember(me, { role: m.role, isOwner: false })) return { ok: false, message: "Only the owner can manage Admins." };
  if (m.userId === me.userId) return { ok: false, message: "You can't switch yourself off." };
  if (status === "ACTIVE") {
    const limit = canInvite(await counted(businessId, m.id), await pro(businessId));
    if (!limit.ok) return limit;
  }
  // Turning someone back on who never joined puts them back to Invited.
  await prismadb.staffMember.update({ where: { id: m.id }, data: { status: status === "ACTIVE" && !m.userId ? "INVITED" : status } });
  return { ok: true };
}

export async function removeMember(businessId: string, memberId: string): Promise<Result> {
  const me = await assertCan(businessId, "team.manage");
  const m = await loadMember(businessId, memberId);
  if (!m) return { ok: true };
  if (!canManageMember(me, { role: m.role, isOwner: false })) return { ok: false, message: "Only the owner can manage Admins." };
  if (m.userId === me.userId) return { ok: false, message: "You can't remove yourself." };
  await prismadb.staffMember.delete({ where: { id: m.id } });
  return { ok: true };
}

export async function saveRole(businessId: string, id: string | null, input: { name: string; basedOn: string; permissions: string[] }): Promise<{ ok: true; id: string } | { ok: false; message: string }> {
  await assertCan(businessId, "team.manage");
  if (!(await pro(businessId))) return { ok: false, message: "Custom roles are a Pro feature." };
  const name = String(input?.name ?? "").trim().slice(0, 40);
  if (!name) return { ok: false, message: "Give the role a name." };
  if (Object.values(BUILT_IN_ROLES).some((r) => r.name.toLowerCase() === name.toLowerCase())) return { ok: false, message: "That name is used by a built-in role." };
  const basedOn = isBuiltIn(input?.basedOn) ? input.basedOn : "floor";
  // team.manage stays with the owner and Admins: a custom role can't hand it out.
  const permissions = cleanPermissions(input?.permissions).filter((p) => p !== "team.manage");
  try {
    if (id) {
      const r = await prismadb.staffRole.updateMany({ where: { id, businessId }, data: { name, permissions } });
      if (!r.count) return { ok: false, message: "Not found." };
      return { ok: true, id };
    }
    const r = await prismadb.staffRole.create({ data: { businessId, name, basedOn, permissions } });
    return { ok: true, id: r.id };
  } catch (e) {
    if ((e as { code?: string }).code === "P2002") return { ok: false, message: "You already have a role with that name." };
    throw e;
  }
}

export async function deleteRole(businessId: string, id: string): Promise<Result> {
  await assertCan(businessId, "team.manage");
  const used = await prismadb.staffMember.count({ where: { businessId, customRoleId: id } });
  if (used) return { ok: false, message: `${used === 1 ? "1 person has" : `${used} people have`} this role. Give them another role first.` };
  await prismadb.staffRole.deleteMany({ where: { id, businessId } });
  return { ok: true };
}

/** The join link: links the signed-in Clerk user to the invite when their verified email matches. */
export async function joinTeam(token: string): Promise<{ ok: true; businessId: string; path: string } | { ok: false; message: string }> {
  const user = await currentUser();
  if (!user) return { ok: false, message: "Please sign in first." };
  if (typeof token !== "string" || !/^[0-9a-f]{64}$/.test(token)) return { ok: false, message: "This invite link isn't valid." };
  const m = await prismadb.staffMember.findFirst({ where: { inviteHash: hashToken(token) } });
  if (!m || m.status !== "INVITED") return { ok: false, message: "This invite has already been used or was cancelled. Ask for a new one." };
  if (!m.inviteExpires || m.inviteExpires.getTime() < Date.now()) return { ok: false, message: "This invite has expired. Ask for a new one." };
  const emails = user.emailAddresses.map((e) => ({ emailAddress: e.emailAddress, verified: e.verification?.status === "verified" }));
  if (!matchInviteEmail(m.email, emails)) return { ok: false, message: `This invite was sent to ${maskEmail(m.email)}. Sign in with that email.` };
  const taken = await prismadb.staffMember.findFirst({ where: { businessId: m.businessId, userId: user.id }, select: { id: true } });
  if (taken) return { ok: false, message: "You're already on this team with another email." };
  const name = [user.firstName, user.lastName].filter(Boolean).join(" ").trim() || null;
  await prismadb.staffMember.update({
    where: { id: m.id },
    data: { userId: user.id, name, status: "ACTIVE", joinedAt: new Date(), inviteHash: null, inviteExpires: null },
  });
  const access = await getAccess(m.businessId);
  return { ok: true, businessId: m.businessId, path: access ? firstAllowedPath(access.permissions) : "" };
}
