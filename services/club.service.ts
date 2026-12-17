import { createHmac, randomBytes } from "crypto";
import { cookies } from "next/headers";
import prismadb from "@restura/lib/prismadb";
import { can } from "@restura/lib/plans/features";
import { cleanEmail } from "@restura/lib/email/rules";
import { hashCode, makeLoginCode, readSession, signSession } from "@restura/lib/club/session";
import { birthdayToday, localDate, type CleanMember } from "@restura/lib/club/member";
import { stampsFor } from "@restura/lib/club/stamps";
import { issueRewardCode, rewardText } from "@restura/services/deal.service";
import { sendClubEmail } from "@restura/services/email.service";
import { SHOWN } from "@restura/lib/orders/shown";

// Each restaurant's own guest club (spec §3–§5). Guests never use Clerk: a signed cookie per restaurant.

const SESSION_DAYS = 60;
const CODE_MINUTES = 10;
const MAX_SENDS = 3; // per email per restaurant every 15 minutes
const MAX_TRIES = 5; // per code
const REWARD_DAYS = 30;

export class ClubError extends Error {}

/**
 * GUEST_SESSION_SECRET when set; otherwise a key derived one-way from CLERK_SECRET_KEY (already set),
 * so the club works without extra setup and the Clerk key itself is never used or exposed.
 */
export const sessionSecret = (): string | null => {
  const s = process.env.GUEST_SESSION_SECRET;
  if (s && s.length >= 16) return s;
  const clerk = process.env.CLERK_SECRET_KEY;
  return clerk ? createHmac("sha256", clerk).update("restura-guest-session-v1").digest("hex") : null;
};
const secret = sessionSecret;
export const cookieName = (businessId: string) => `club_${businessId}`;

const CLUB = {
  id: true, name: true, plan: true, planUntil: true, timeZone: true, clubOn: true,
  loyaltyOn: true, loyaltyEvery: true, loyaltyRewardKind: true, loyaltyRewardValue: true,
  welcomeOn: true, welcomeKind: true, welcomeValue: true,
  birthdayOn: true, birthdayKind: true, birthdayValue: true,
} as const;
type ClubBiz = NonNullable<Awaited<ReturnType<typeof loadClub>>>;

const loadClub = (businessId: string) => prismadb.business.findUnique({ where: { id: businessId }, select: CLUB });

/** The club is on for guests: switched on, on Pro, and the session secret is set. */
export const clubReady = (b: { clubOn: boolean; plan: string; planUntil: Date | null }) => b.clubOn && can(b, "club", new Date()) && !!secret();

async function readyClub(businessId: string): Promise<ClubBiz> {
  const b = typeof businessId === "string" ? await loadClub(businessId) : null;
  if (!b || !clubReady(b)) throw new ClubError("This restaurant's club isn't open");
  return b;
}

/** Emails a 6-digit code. Joining and signing in are the same step. */
export async function requestCode(businessId: string, rawEmail: unknown): Promise<void> {
  const b = await readyClub(businessId);
  const email = cleanEmail(typeof rawEmail === "string" ? rawEmail : "");
  if (!email) throw new ClubError("Enter a valid email address");
  const recent = await prismadb.memberLoginCode.count({ where: { businessId, email, createdAt: { gte: new Date(Date.now() - 15 * 60_000) } } });
  if (recent >= MAX_SENDS) throw new ClubError("That's a lot of codes. Try again in a few minutes.");
  const code = makeLoginCode(randomBytes(4));
  const row = await prismadb.memberLoginCode.create({
    data: { businessId, email, codeHash: hashCode(code, email, businessId, secret()!), expiresAt: new Date(Date.now() + CODE_MINUTES * 60_000) },
  });
  const sent = await sendClubEmail(b.id, "club-code", email, `club-code:${row.id}`, { type: "club", customerName: "", code });
  if (!sent.ok) throw new ClubError("We couldn't send the email just now. Please try again later.");
}

/** Checks the code; the first time, creates the member (and the welcome reward). Sets the cookie. */
export async function verifyCode(businessId: string, rawEmail: unknown, rawCode: unknown) {
  const b = await readyClub(businessId);
  const email = cleanEmail(typeof rawEmail === "string" ? rawEmail : "");
  const code = typeof rawCode === "string" ? rawCode.replace(/\D/g, "") : "";
  if (!email || code.length !== 6) throw new ClubError("Enter the 6-digit code from the email");

  const row = await prismadb.memberLoginCode.findFirst({ where: { businessId, email, expiresAt: { gt: new Date() } }, orderBy: { createdAt: "desc" } });
  if (!row) throw new ClubError("That code has expired. Ask for a new one.");
  // Count the try before checking, so parallel guesses can't get past the limit.
  const counted = await prismadb.memberLoginCode.updateMany({ where: { id: row.id, attempts: { lt: MAX_TRIES } }, data: { attempts: { increment: 1 } } });
  if (!counted.count) throw new ClubError("Too many tries. Ask for a new code.");
  if (hashCode(code, email, businessId, secret()!) !== row.codeHash) throw new ClubError("That code isn't right. Check the email and try again.");

  await prismadb.memberLoginCode.deleteMany({ where: { businessId, email } });
  let member = await prismadb.member.findUnique({ where: { businessId_email: { businessId, email } } });
  if (!member) {
    member = await prismadb.member.upsert({ where: { businessId_email: { businessId, email } }, create: { businessId, email }, update: {} });
    if (b.welcomeOn) await grantReward(b, member, "WELCOME", `welcome:${member.id}`, b.welcomeKind, b.welcomeValue);
  }
  const exp = Date.now() + SESSION_DAYS * 86_400_000;
  cookies().set(cookieName(businessId), signSession(member.id, businessId, exp, secret()!), {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", expires: new Date(exp),
  });
  return member;
}

export function signOut(businessId: string) {
  cookies().delete(cookieName(businessId));
}

/** The signed-in member for this restaurant's website, or null. A deleted member is signed out. */
export async function currentMember(businessId: string) {
  const s = secret();
  if (!s || typeof businessId !== "string") return null;
  const id = readSession(cookies().get(cookieName(businessId))?.value, businessId, Date.now(), s);
  return id ? prismadb.member.findFirst({ where: { id, businessId } }) : null;
}

/** The member email to treat as "in the club" for pricing: only when the club is open. */
export async function memberEmailFor(businessId: string): Promise<string | null> {
  const m = await currentMember(businessId);
  if (!m) return null;
  const b = await loadClub(businessId);
  return b && clubReady(b) ? m.email : null;
}

export async function updateMember(businessId: string, value: CleanMember) {
  const m = await currentMember(businessId);
  if (!m) throw new ClubError("Please sign in again");
  return prismadb.member.update({ where: { id: m.id }, data: value });
}

/** Deletes the member, their sign-in codes and unused personal codes. Their orders stay. */
export async function leaveClub(businessId: string) {
  const m = await currentMember(businessId);
  if (m) {
    await prismadb.$transaction([
      prismadb.memberLoginCode.deleteMany({ where: { businessId, email: m.email } }),
      prismadb.rewardCode.deleteMany({ where: { businessId, email: m.email, usedAt: null } }),
      prismadb.member.delete({ where: { id: m.id } }),
    ]);
  }
  signOut(businessId);
}

/** Creates a personal reward once per key and emails it. True when it was new. */
async function grantReward(b: ClubBiz, member: { email: string; name: string | null }, reason: string, key: string, kind: ClubBiz["welcomeKind"], value: number): Promise<boolean> {
  const r = await issueRewardCode({ businessId: b.id, businessName: b.name || "", key, email: member.email, reason, kind, value, days: REWARD_DAYS });
  if (!r?.created) return false;
  await sendClubEmail(b.id, "reward-ready", member.email, `reward:${key}`, {
    type: "club",
    customerName: member.name ?? "",
    reward: { code: r.code, text: rewardText(r.kind, r.value), expires: r.expiresAt.toISOString().slice(0, 10), why: reason },
  });
  return true;
}

const deliveredCount = (businessId: string, email: string) =>
  prismadb.order.count({ where: { businessId, status: "DELIVERED", customerEmail: { equals: email, mode: "insensitive" } } });

/** After an order is delivered: a loyalty reward on every Nth delivered order. Never throws. */
export async function loyaltyAfterDelivered(orderId: string): Promise<void> {
  try {
    const o = await prismadb.order.findUnique({ where: { id: orderId }, select: { businessId: true, customerEmail: true, status: true } });
    const email = cleanEmail(o?.customerEmail);
    if (!o || !email || o.status !== "DELIVERED") return;
    const b = await loadClub(o.businessId);
    if (!b || !clubReady(b) || !b.loyaltyOn) return;
    const member = await prismadb.member.findUnique({ where: { businessId_email: { businessId: b.id, email } } });
    if (!member) return;
    const count = await deliveredCount(b.id, email);
    // The key makes a milestone pay out once, even if the order flips back and forth.
    if (count > 0 && count % b.loyaltyEvery === 0) {
      await grantReward(b, member, "LOYALTY", `loyalty:${member.id}:${count / b.loyaltyEvery}`, b.loyaltyRewardKind, b.loyaltyRewardValue);
    }
  } catch (e) {
    console.error("[club] loyalty:", (e as Error).message);
  }
}

/** Daily: birthday treats for members who said yes to deals by email. Gives back how many were sent. */
export async function birthdayTreats(now = new Date()): Promise<number> {
  const businesses = await prismadb.business.findMany({ where: { clubOn: true, birthdayOn: true, plan: "PRO" }, select: CLUB });
  let sent = 0;
  for (const b of businesses.filter(clubReady)) {
    try {
      const today = localDate(now, b.timeZone);
      const months = today.month === 2 && today.day === 28 ? [2] : [today.month];
      const members = await prismadb.member.findMany({ where: { businessId: b.id, marketing: true, birthMonth: { in: months } } });
      for (const m of members.filter((m) => m.birthMonth && m.birthDay && birthdayToday(m.birthMonth, m.birthDay, today))) {
        if (await grantReward(b, m, "BIRTHDAY", `birthday:${m.id}:${today.year}`, b.birthdayKind, b.birthdayValue)) sent++;
      }
    } catch (e) {
      console.error("[club] birthdays", b.id, (e as Error).message);
    }
  }
  return sent;
}

/** What joining gets you, for the club page and the welcome popup. */
export function clubPerks(b: {
  loyaltyOn: boolean; loyaltyEvery: number; loyaltyRewardKind: string; loyaltyRewardValue: number;
  welcomeOn: boolean; welcomeKind: string; welcomeValue: number; birthdayOn: boolean;
}): { icon: "stamp" | "gift" | "cake"; text: string }[] {
  return [
    ...(b.loyaltyOn ? [{ icon: "stamp" as const, text: `Every ${b.loyaltyEvery} orders: ${rewardText(b.loyaltyRewardKind, b.loyaltyRewardValue)}` }] : []),
    ...(b.welcomeOn ? [{ icon: "gift" as const, text: `For joining: ${rewardText(b.welcomeKind, b.welcomeValue)}` }] : []),
    ...(b.birthdayOn ? [{ icon: "cake" as const, text: "A treat on your birthday" }] : []),
    { icon: "gift" as const, text: "Member-only deals" },
  ];
}

/** A member's unused, unexpired personal codes, soonest to expire first. */
export async function memberRewards(businessId: string, email: string) {
  const rows = await prismadb.rewardCode.findMany({ where: { businessId, email, usedAt: null, expiresAt: { gt: new Date() } }, orderBy: { expiresAt: "asc" } });
  return rows.map((r) => ({ code: r.code, text: rewardText(r.kind, r.value), reason: r.reason, expires: r.expiresAt.toISOString().slice(0, 10) }));
}

export type ClubPageData = {
  member: { email: string; name: string | null; birthMonth: number | null; birthDay: number | null; marketing: boolean; since: string };
  loyalty: { stamps: number; every: number; toGo: number; reward: string } | null;
  rewards: { code: string; text: string; reason: string; expires: string }[];
  orders: { number: string; at: string; total: number; status: string; items: { menuId: string; title: string; quantity: number; price: number; hasChoices: boolean }[] }[];
};

/** Everything the "My club" page shows for the signed-in member. */
export async function clubPage(businessId: string): Promise<ClubPageData | null> {
  const m = await currentMember(businessId);
  const b = m ? await loadClub(businessId) : null;
  if (!m || !b || !clubReady(b)) return null;
  const [delivered, rewards, orders] = await Promise.all([
    b.loyaltyOn ? deliveredCount(b.id, m.email) : Promise.resolve(0),
    memberRewards(businessId, m.email),
    prismadb.order.findMany({
      where: { businessId, ...SHOWN, customerEmail: { equals: m.email, mode: "insensitive" } },
      orderBy: { createdAt: "desc" },
      take: 10,
      select: { orderNumber: true, createdAt: true, total: true, status: true, orderItems: { select: { menuId: true, quantity: true, options: true, menu: { select: { title: true, price: true, isAvailable: true } } } } },
    }),
  ]);
  return {
    member: { email: m.email, name: m.name, birthMonth: m.birthMonth, birthDay: m.birthDay, marketing: m.marketing, since: m.createdAt.toISOString() },
    loyalty: b.loyaltyOn ? { ...stampsFor(delivered, b.loyaltyEvery), reward: rewardText(b.loyaltyRewardKind, b.loyaltyRewardValue) } : null,
    rewards,
    orders: orders.map((o) => ({
      number: o.orderNumber,
      at: o.createdAt.toISOString(),
      total: o.total,
      status: o.status,
      items: o.orderItems
        .filter((i) => i.menu.isAvailable !== false)
        .map((i) => ({ menuId: i.menuId, title: i.menu.title, quantity: i.quantity, price: Number(i.menu.price) || 0, hasChoices: Array.isArray(i.options) && i.options.length > 0 })),
    })),
  };
}
