import { Prisma } from "@prisma/client";
import prismadb from "@restura/lib/prismadb";
import {
  bookingEmailFor,
  cleanEmail,
  dedupeKey,
  orderEmailFor,
  REVIEW_COOLDOWN_DAYS,
  type EmailKind,
} from "@restura/lib/email/rules";
import { BRAND_COLORS, renderEmail, type Brand, type BookingView, type ClubView, type OrderView } from "@restura/lib/email/templates";
import { bookingIcs } from "@restura/lib/email/ics";
import { emailConfigured, fromFor, sendViaProvider } from "@restura/lib/email/provider";
import { unsubscribeToken } from "@restura/lib/email/token";
import { can, PRO_EMAIL_KINDS } from "@restura/lib/plans/features";
import { codePrefix } from "@restura/lib/deals/codes";
import { issueRewardCode, rewardText } from "@restura/services/deal.service";

// Guest emails. Every public function here swallows its own errors: an email problem
// must never fail or slow down the order/booking change that triggered it.

const MAX_ATTEMPTS = 3;
const site = () => (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/$/, "");

const BUSINESS = {
  id: true,
  name: true,
  logo: true,
  address: true,
  phone: true,
  email: true,
  storefrontTheme: true,
  emailsOff: true,
  plan: true,
  planUntil: true,
  comeBackOn: true,
  comeBackKind: true,
  comeBackValue: true,
  comeBackDays: true,
} satisfies Prisma.BusinessSelect;
type Biz = Prisma.BusinessGetPayload<{ select: typeof BUSINESS }>;

const ORDER = { orderItems: { include: { menu: { select: { title: true } } } }, business: { select: BUSINESS } } satisfies Prisma.OrderInclude;
type OrderRow = Prisma.OrderGetPayload<{ include: typeof ORDER }>;
const BOOKING = { business: { select: BUSINESS } } satisfies Prisma.BookingInclude;
type BookingRow = Prisma.BookingGetPayload<{ include: typeof BOOKING }>;

const brandOf = (b: Biz): Brand => ({
  name: b.name || "Our restaurant",
  logo: b.logo || null,
  address: b.address || null,
  phone: b.phone || null,
  color: BRAND_COLORS[b.storefrontTheme] ?? BRAND_COLORS.tomato,
  siteUrl: site(),
  businessId: b.id,
});

const orderView = (o: OrderRow): OrderView => ({
  type: "order",
  orderNumber: o.orderNumber,
  customerName: o.customerName,
  orderType: o.orderType,
  items: o.orderItems.map((i) => ({ title: i.menu?.title ?? "Item", qty: i.quantity, price: i.quantity ? i.total / i.quantity : i.price })),
  subtotal: o.subtotal,
  deliveryCharge: o.deliveryCharge,
  total: o.total,
  status: o.status,
  discount: o.discount,
  discountLabel: o.discountLabel,
  refunded: o.paymentStatus === "REFUNDED",
});

const bookingView = (b: BookingRow): BookingView => ({
  type: "booking",
  bookingNumber: b.bookingNumber,
  customerName: b.customerName,
  date: b.bookingDate.toISOString().slice(0, 10),
  startTime: b.startTime,
  endTime: b.endTime,
  guests: b.numberOfGuests,
  specialRequests: b.specialRequests,
});

type Job = {
  business: Biz;
  kind: EmailKind;
  rawTo: string;
  key: string;
  data: OrderView | BookingView | ClubView;
  orderId?: string;
  bookingId?: string;
};

/** Builds the message for a job (also used by retries). */
function compose(job: Job, to: string) {
  const brand = brandOf(job.business);
  const data =
    job.kind === "review-request" || job.kind === "reward-ready"
      ? {
          ...job.data,
          unsubscribeUrl: `${site()}/api/email/unsubscribe?b=${encodeURIComponent(job.business.id)}&e=${encodeURIComponent(to)}&t=${unsubscribeToken(job.business.id, to)}`,
        }
      : job.data;
  const { subject, html, text } = renderEmail(job.kind, brand, data);
  const attachments =
    job.kind === "booking-confirmed" && job.data.type === "booking"
      ? [{ filename: "booking.ics", content: bookingIcs(job.data, { name: brand.name, address: brand.address }) }]
      : undefined;
  return { to, from: fromFor(brand.name), replyTo: cleanEmail(job.business.email) ?? undefined, subject, html, text, attachments };
}

/**
 * "How was it?" emails get a one-time come-back code when the restaurant turned it on (Deals, Pro).
 * One code per order (key come-back:<orderId>), so a retry reuses the same code.
 */
async function withComeBack(job: Job, to: string): Promise<Job> {
  const b = job.business;
  if (job.kind !== "review-request" || job.data.type !== "order" || !job.orderId || !b.comeBackOn || !can(b, "deals", new Date())) return job;
  const r = await issueRewardCode({
    businessId: b.id, businessName: b.name || "", key: `come-back:${job.orderId}`, email: to, reason: "COME_BACK",
    kind: b.comeBackKind, value: b.comeBackValue, days: b.comeBackDays,
  });
  if (!r) return job;
  return { ...job, data: { ...job.data, comeBack: { code: r.code, text: rewardText(r.kind, r.value), expires: r.expiresAt.toISOString().slice(0, 10) } } };
}

const isDuplicate = (e: unknown) => e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002";

/** Logs first (the unique key stops a second send), then sends and records the outcome. */
async function deliver(job: Job, opts: { ignoreSwitches?: boolean } = {}): Promise<{ ok: boolean; error?: string }> {
  const { business, kind } = job;
  if (PRO_EMAIL_KINDS.includes(kind) && !can(business, "proEmails", new Date())) return { ok: false, error: "Pro email" };
  if (!opts.ignoreSwitches && business.emailsOff.includes(kind)) return { ok: false, error: "Switched off" };
  const to = cleanEmail(job.rawTo);
  const base = { businessId: business.id, kind, dedupeKey: job.key, orderId: job.orderId, bookingId: job.bookingId };

  if (kind === "reward-ready" && to) {
    const optedOut = await prismadb.emailOptOut.findUnique({ where: { businessId_email: { businessId: business.id, email: to } } });
    if (optedOut) return { ok: false, error: "Unsubscribed" };
  }
  if (kind === "review-request" && to) {
    const since = new Date(Date.now() - REVIEW_COOLDOWN_DAYS * 86_400_000);
    const [optedOut, recent] = await Promise.all([
      prismadb.emailOptOut.findUnique({ where: { businessId_email: { businessId: business.id, email: to } } }),
      prismadb.emailLog.findFirst({ where: { businessId: business.id, kind, to, status: "SENT", createdAt: { gte: since } }, select: { id: true } }),
    ]);
    if (optedOut || recent) return { ok: false, error: optedOut ? "Unsubscribed" : "Asked recently" };
  }

  const skip = !to ? "No valid email" : !emailConfigured() ? "Email not set up" : null;
  let logId: string;
  try {
    const log = await prismadb.emailLog.create({
      // Starts as FAILED so a send cut short (timeout, crash) is picked up by the retry.
      data: { ...base, to: to ?? job.rawTo.slice(0, 200), status: skip ? "SKIPPED" : "FAILED", error: skip ?? "Sending…" },
    });
    logId = log.id;
  } catch (e) {
    if (isDuplicate(e)) return { ok: false, error: "Already sent" };
    throw e;
  }
  if (skip || !to) return { ok: false, error: skip ?? undefined };

  const res = await sendViaProvider(compose(await withComeBack(job, to), to));
  await prismadb.emailLog.update({
    where: { id: logId },
    data: res.ok
      ? { status: "SENT", error: null }
      : { status: "FAILED", error: res.error, attempts: res.retry ? undefined : MAX_ATTEMPTS },
  });
  return res.ok ? { ok: true } : { ok: false, error: res.error };
}

const quietly = async (label: string, fn: () => Promise<unknown>) => {
  try {
    await fn();
  } catch (e) {
    console.error(`[email] ${label}:`, (e as Error).message);
  }
};

function jobsForBooking(b: BookingRow, kinds: EmailKind[], reminderDate?: Date): Job[] {
  return kinds.map((kind) => ({
    business: b.business,
    kind,
    rawTo: kind === "owner-booking-request" ? b.business.email : b.customerEmail,
    key: dedupeKey(kind, b.id, kind === "booking-reminder" ? reminderDate : undefined),
    data: bookingView(b),
    bookingId: b.id,
  }));
}

/** After an order is created or changes status. */
/**
 * A club email to one guest: the sign-in code (always sent) or a reward. key stops a second send.
 * Returns ok: false with a reason when it wasn't sent (no email set up, unsubscribed, …).
 */
export async function sendClubEmail(businessId: string, kind: "club-code" | "reward-ready", to: string, key: string, data: ClubView): Promise<{ ok: boolean; error?: string }> {
  try {
    const business = await loadBusiness(businessId);
    if (!business) return { ok: false, error: "Restaurant not found" };
    return await deliver({ business, kind, rawTo: to, key, data }, { ignoreSwitches: kind === "club-code" });
  } catch (e) {
    console.error(`[email] club ${kind}:`, (e as Error).message);
    return { ok: false, error: "Couldn't send the email" };
  }
}

export async function emailForOrder(orderId: string, event: string): Promise<void> {
  await quietly(`order ${orderId} ${event}`, async () => {
    const o = await prismadb.order.findUnique({ where: { id: orderId }, include: ORDER });
    if (!o) return;
    const kind = orderEmailFor(event, o);
    if (!kind) return;
    await deliver({ business: o.business, kind, rawTo: o.customerEmail, key: dedupeKey(kind, o.id), data: orderView(o), orderId: o.id });
  });
}

/** After a booking is created or changes status. */
export async function emailForBooking(bookingId: string, event: string): Promise<void> {
  await quietly(`booking ${bookingId} ${event}`, async () => {
    const kinds = bookingEmailFor(event);
    if (!kinds.length) return;
    const b = await prismadb.booking.findUnique({ where: { id: bookingId }, include: BOOKING });
    if (!b) return;
    for (const job of jobsForBooking(b, kinds)) await deliver(job);
  });
}

export async function sendReminder(bookingId: string, tomorrow: Date): Promise<void> {
  await quietly(`reminder ${bookingId}`, async () => {
    const b = await prismadb.booking.findUnique({ where: { id: bookingId }, include: BOOKING });
    if (!b) return;
    await deliver(jobsForBooking(b, ["booking-reminder"], tomorrow)[0]);
  });
}

/** Re-sends emails that failed for a reason worth retrying (rate limit, outage, timeout). */
export async function retryFailed(limit = 50): Promise<number> {
  if (!emailConfigured()) return 0;
  const rows = await prismadb.emailLog.findMany({
    where: { status: "FAILED", attempts: { lt: MAX_ATTEMPTS }, updatedAt: { lt: new Date(Date.now() - 2 * 60_000) } },
    orderBy: { createdAt: "asc" },
    take: limit,
  });
  let sent = 0;
  for (const row of rows) {
    await quietly(`retry ${row.id}`, async () => {
      let job: Job | null = null;
      if (row.orderId) {
        const o = await prismadb.order.findUnique({ where: { id: row.orderId }, include: ORDER });
        if (o) job = { business: o.business, kind: row.kind as EmailKind, rawTo: o.customerEmail, key: row.dedupeKey, data: orderView(o), orderId: o.id };
      } else if (row.bookingId) {
        const b = await prismadb.booking.findUnique({ where: { id: row.bookingId }, include: BOOKING });
        if (b) job = { ...jobsForBooking(b, [row.kind as EmailKind])[0], key: row.dedupeKey };
      }
      if (!job) {
        // shortcut: club emails (no order or booking) aren't retried; a sign-in code is stale by then anyway
        await prismadb.emailLog.update({ where: { id: row.id }, data: { attempts: MAX_ATTEMPTS, error: row.kind.startsWith("club") || row.kind === "reward-ready" ? "Not retried" : "Order or booking no longer exists" } });
        return;
      }
      if (PRO_EMAIL_KINDS.includes(job.kind) && !can(job.business, "proEmails", new Date())) {
        await prismadb.emailLog.update({ where: { id: row.id }, data: { attempts: MAX_ATTEMPTS, error: "Pro email (plan ended)" } });
        return;
      }
      const res = await sendViaProvider(compose(await withComeBack(job, row.to), row.to));
      await prismadb.emailLog.update({
        where: { id: row.id },
        data: res.ok
          ? { status: "SENT", error: null, attempts: { increment: 1 } }
          : { error: res.error, attempts: res.retry ? { increment: 1 } : MAX_ATTEMPTS },
      });
      if (res.ok) sent++;
    });
  }
  return sent;
}

// ---- Settings page: samples, previews and test sends ----

function sampleFor(kind: EmailKind): OrderView | BookingView | ClubView {
  const day = new Date(Date.now() + 2 * 86_400_000).toISOString().slice(0, 10);
  if (kind === "club-code") return { type: "club", customerName: "Sam Guest", code: "482913" };
  if (kind === "reward-ready") return { type: "club", customerName: "Sam Guest", reward: { code: "CLUB-7KQ2XM", text: "$10 off your next order", expires: new Date(Date.now() + 30 * 86_400_000).toISOString().slice(0, 10), why: "LOYALTY" } };
  const booking: BookingView = {
    type: "booking",
    bookingNumber: "BK-SAMPLE",
    customerName: "Sam Guest",
    date: day,
    startTime: "19:00",
    endTime: "21:00",
    guests: 4,
    specialRequests: "Window seat if possible",
  };
  const order: OrderView = {
    type: "order",
    orderNumber: "ORD-SAMPLE-A1B2C3",
    customerName: "Sam Guest",
    orderType: "TAKEAWAY",
    items: [
      { title: "Chicken momo", qty: 2, price: 12.5 },
      { title: "Mango lassi", qty: 1, price: 6 },
    ],
    subtotal: 31,
    deliveryCharge: 0,
    total: 31,
    status: "PENDING",
  };
  return kind.startsWith("order") || kind === "review-request" ? order : booking;
}

async function loadBusiness(businessId: string) {
  return prismadb.business.findUnique({ where: { id: businessId }, select: BUSINESS });
}

export async function previewEmail(businessId: string, kind: EmailKind) {
  const business = await loadBusiness(businessId);
  if (!business) throw new Error("Not found");
  const data = sampleFor(kind);
  const withLink =
    kind === "review-request"
      ? {
          ...data,
          unsubscribeUrl: `${site()}/api/email/unsubscribe`,
          ...(business.comeBackOn && can(business, "deals", new Date()) && data.type === "order"
            ? { comeBack: { code: `${codePrefix(business.name || "")}-7KQ2XM`, text: rewardText(business.comeBackKind, business.comeBackValue), expires: new Date(Date.now() + business.comeBackDays * 86_400_000).toISOString().slice(0, 10) } }
            : {}),
        }
      : data;
  const { subject, html } = renderEmail(kind, brandOf(business), withLink);
  return { subject, html };
}

/** Sends a sample to the owner's own address. Ignores the on/off switches. */
export async function sendTestEmail(businessId: string, kind: EmailKind): Promise<{ ok: boolean; error?: string }> {
  try {
    const business = await loadBusiness(businessId);
    if (!business) return { ok: false, error: "Restaurant not found" };
    if (!emailConfigured()) return { ok: false, error: "Email isn't set up yet" };
    if (!cleanEmail(business.email)) return { ok: false, error: "Add a valid email in Restaurant details first" };
    return await deliver(
      { business, kind, rawTo: business.email, key: `test:${kind}:${Date.now()}`, data: sampleFor(kind) },
      { ignoreSwitches: true }
    );
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}

/** The join link for a new staff member. Not logged or retried like guest emails: the Team page can resend or copy it. */
export async function sendStaffInvite(businessId: string, to: string, data: { roleName: string; link: string; inviterName: string }): Promise<{ ok: boolean; error?: string }> {
  if (!emailConfigured()) return { ok: false, error: "Email not set up" };
  try {
    const business = await loadBusiness(businessId);
    if (!business) return { ok: false, error: "Restaurant not found" };
    const brand = brandOf(business);
    const { subject, html, text } = renderEmail("staff-invite", brand, { type: "staff-invite", customerName: "", ...data });
    const res = await sendViaProvider({ to, from: fromFor(brand.name), replyTo: cleanEmail(business.email) ?? undefined, subject, html, text });
    return res.ok ? { ok: true } : { ok: false, error: res.error };
  } catch (e) {
    console.error("[email] staff invite:", (e as Error).message);
    return { ok: false, error: "Couldn't send the email" };
  }
}

export const appUrl = site;
