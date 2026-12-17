"use server";

import prismadb from "@restura/lib/prismadb";
import { allowed } from "@restura/lib/auth/access";
import { requireFeature } from "@restura/lib/plans/server";
import { cleanClubSettings, type ClubSettings } from "@restura/lib/club/member";
import { sessionSecret } from "@restura/services/club.service";
import { COUNTED } from "@restura/lib/orders/shown";

async function guard(businessId: string) {
  if (!businessId || !(await allowed(businessId, "deals.manage"))) throw new Error("Not allowed");
  await requireFeature(businessId, "club");
}

export type ClubMemberRow = { id: string; email: string; name: string | null; joined: string; birthday: string | null; marketing: boolean; orders: number };
export type ClubPage = {
  settings: ClubSettings;
  /** GUEST_SESSION_SECRET is set, so guests can sign in. */
  signInReady: boolean;
  stats: { members: number; newThisMonth: number; rewardsEarned: number; rewardsUsed: number };
  members: ClubMemberRow[];
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const CLUB_REASONS = ["WELCOME", "BIRTHDAY", "LOYALTY"];

/** Everything the Club page shows: settings, numbers and the member list. Owner only, Pro. */
export async function getClubPage(businessId: string): Promise<ClubPage> {
  await guard(businessId);
  const monthStart = new Date();
  monthStart.setUTCDate(1);
  monthStart.setUTCHours(0, 0, 0, 0);
  const [b, members, newThisMonth, earned, used] = await Promise.all([
    prismadb.business.findUnique({
      where: { id: businessId },
      select: {
        clubOn: true, loyaltyOn: true, loyaltyEvery: true, loyaltyRewardKind: true, loyaltyRewardValue: true,
        welcomeOn: true, welcomeKind: true, welcomeValue: true, birthdayOn: true, birthdayKind: true, birthdayValue: true,
      },
    }),
    // shortcut: loads every member; fine for thousands, paginate beyond that.
    prismadb.member.findMany({ where: { businessId }, orderBy: { createdAt: "desc" } }),
    prismadb.member.count({ where: { businessId, createdAt: { gte: monthStart } } }),
    prismadb.rewardCode.count({ where: { businessId, reason: { in: CLUB_REASONS } } }),
    prismadb.rewardCode.count({ where: { businessId, reason: { in: CLUB_REASONS }, usedAt: { not: null } } }),
  ]);
  if (!b) throw new Error("Not found");
  const counts = members.length
    ? await prismadb.order.groupBy({ by: ["customerEmail"], where: { businessId, ...COUNTED }, _count: { _all: true } })
    : [];
  const ordersOf = new Map<string, number>();
  for (const c of counts) {
    const k = c.customerEmail.trim().toLowerCase();
    ordersOf.set(k, (ordersOf.get(k) ?? 0) + c._count._all);
  }
  const kind = (k: string) => (k === "BUY_X_GET_Y" ? "PERCENT" : k) as ClubSettings["welcomeKind"];
  return {
    settings: { ...b, loyaltyRewardKind: kind(b.loyaltyRewardKind), welcomeKind: kind(b.welcomeKind), birthdayKind: kind(b.birthdayKind) },
    signInReady: !!sessionSecret(),
    stats: { members: members.length, newThisMonth, rewardsEarned: earned, rewardsUsed: used },
    members: members.map((m) => ({
      id: m.id,
      email: m.email,
      name: m.name,
      joined: m.createdAt.toISOString(),
      birthday: m.birthMonth && m.birthDay ? `${m.birthDay} ${MONTHS[m.birthMonth - 1]}` : null,
      marketing: m.marketing,
      orders: ordersOf.get(m.email) ?? 0,
    })),
  };
}

export async function saveClubSettings(businessId: string, input: Record<string, unknown>): Promise<{ ok: true } | { ok: false; error: string }> {
  await guard(businessId);
  const clean = cleanClubSettings(input);
  if (!clean.ok) return clean;
  await prismadb.business.update({ where: { id: businessId }, data: clean.value });
  return { ok: true };
}

/** Removes a member (like "Leave the club"): their sign-in codes and unused rewards go too. Orders stay. */
export async function removeMember(businessId: string, memberId: string): Promise<void> {
  await guard(businessId);
  const m = await prismadb.member.findFirst({ where: { id: memberId, businessId } });
  if (!m) return;
  await prismadb.$transaction([
    prismadb.memberLoginCode.deleteMany({ where: { businessId, email: m.email } }),
    prismadb.rewardCode.deleteMany({ where: { businessId, email: m.email, usedAt: null } }),
    prismadb.member.delete({ where: { id: m.id } }),
  ]);
}
