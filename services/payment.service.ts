import { logOrderPayment } from "@restura/services/activity.service";
import prismadb from "@restura/lib/prismadb";
import { paymentsConfigured, stripe } from "@restura/lib/stripe";
import { accountState, type AccountState } from "@restura/lib/payments/account";
import { logError } from "@restura/lib/utils/error-handler";
import { OrderInputError } from "@restura/lib/orders/price";
import { orderCode } from "@restura/lib/orders/kitchen";
import { toCents } from "@restura/lib/payments/rules";
import { releaseDiscount } from "@restura/services/deal.service";
import { releaseNewOrder } from "@restura/services/order.service";
import { eventAction, sweepAction } from "@restura/lib/payments/events";
import { refundDecision } from "@restura/lib/payments/refund";
import { notifyRefundFailed } from "@restura/services/notification.service";

// ---- Connecting a restaurant's own Stripe account (Connect, Accounts v2) ----
// The restaurant is the merchant: full Stripe Dashboard, Stripe bills its fees and owns losses,
// and guests are charged directly on its account. Restura takes nothing.

/** Stripe's onboarding link for this restaurant, creating its account the first time. */
export async function connectLink(businessId: string, origin: string): Promise<string> {
  const b = await prismadb.business.findUnique({ where: { id: businessId }, select: { stripeAccountId: true, email: true, name: true } });
  if (!b) throw new Error("Restaurant not found");
  let account = b.stripeAccountId;
  if (!account) {
    const created = await stripe().v2.core.accounts.create({
      contact_email: b.email || undefined,
      display_name: b.name || undefined,
      dashboard: "full",
      identity: { country: "au" },
      configuration: { merchant: { capabilities: { card_payments: { requested: true } } } },
      defaults: { currency: "aud", locales: ["en-AU"], responsibilities: { fees_collector: "stripe", losses_collector: "stripe" } },
    });
    account = created.id;
    // Only set it if nobody else did meanwhile (two clicks), so a restaurant never gets two accounts.
    const r = await prismadb.business.updateMany({ where: { id: businessId, stripeAccountId: null }, data: { stripeAccountId: account } });
    if (!r.count) account = (await prismadb.business.findUnique({ where: { id: businessId }, select: { stripeAccountId: true } }))!.stripeAccountId!;
  }
  const back = `${origin}/${businessId}/settings/payments`;
  const link = await stripe().v2.core.accountLinks.create({
    account,
    use_case: { type: "account_onboarding", account_onboarding: { collection_options: { fields: "eventually_due" }, refresh_url: back, return_url: back } },
  });
  return link.url;
}

/** Asks Stripe whether card payments are switched on for the account and saves the answer. */
export async function syncAccount(accountId: string): Promise<{ state: AccountState; name: string | null }> {
  const a = await stripe().v2.core.accounts.retrieve(accountId, { include: ["configuration.merchant", "identity"] });
  const state = accountState({ cardPayments: a.configuration?.merchant?.capabilities?.card_payments?.status });
  await prismadb.business.updateMany({ where: { stripeAccountId: accountId }, data: { stripeReady: state === "ready" } });
  return { state, name: a.display_name ?? a.identity?.business_details?.registered_name ?? a.contact_email ?? null };
}

export type PaymentSettings = { configured: boolean; state: AccountState; accountName: string | null };

export async function paymentSettings(businessId: string): Promise<PaymentSettings> {
  const configured = paymentsConfigured();
  const b = await prismadb.business.findUnique({ where: { id: businessId }, select: { stripeAccountId: true, stripeReady: true } });
  if (!configured || !b?.stripeAccountId) return { configured, state: "none", accountName: null };
  try {
    const { state, name } = await syncAccount(b.stripeAccountId);
    return { configured, state, accountName: name };
  } catch (e) {
    logError(e, "Stripe account check");
    return { configured, state: b.stripeReady ? "ready" : "unfinished", accountName: null };
  }
}

/** Forgets the account here. It stays the restaurant's own in Stripe, with its money and history. */
export async function disconnect(businessId: string): Promise<void> {
  await prismadb.business.update({ where: { id: businessId }, data: { stripeAccountId: null, stripeReady: false } });
}

// ---- Paying for an order on Stripe's own page (Checkout, on the restaurant's account) ----

const CHECKOUT_MINUTES = 31; // Stripe's shortest allowed lifetime is 30

/**
 * Opens Stripe Checkout for an AWAITING_PAYMENT order and returns its URL. The whole total is one
 * line (deals make per-dish prices differ from the total); the dishes are listed in its description.
 * If Stripe fails, the order is dropped and the guest sees a message to try again.
 */
export async function openCheckout(orderId: string, origin: string): Promise<string> {
  const o = await prismadb.order.findUnique({
    where: { id: orderId },
    include: { orderItems: { include: { menu: { select: { title: true } } } }, business: { select: { name: true, stripeAccountId: true } } },
  });
  if (!o || o.status !== "AWAITING_PAYMENT" || !o.business.stripeAccountId) throw new OrderInputError("We couldn't open the payment page. Please try again.");
  const code = orderCode(o.orderNumber) ?? o.orderNumber;
  const base = `${origin}/restaurant/${o.businessId}`;
  const dishes = o.orderItems.map((i) => `${i.quantity} × ${i.menu.title}`).join(", ");
  try {
    const session = await stripe().checkout.sessions.create(
      {
        mode: "payment",
        line_items: [
          {
            quantity: 1,
            price_data: {
              currency: "aud",
              unit_amount: toCents(o.total),
              product_data: { name: `Order ${code} · ${o.business.name || "Restaurant"}`, description: dishes.slice(0, 500) || undefined },
            },
          },
        ],
        customer_email: o.customerEmail || undefined,
        client_reference_id: o.id,
        metadata: { orderId: o.id, businessId: o.businessId },
        payment_intent_data: { metadata: { orderId: o.id, businessId: o.businessId } },
        expires_at: Math.floor(Date.now() / 1000) + CHECKOUT_MINUTES * 60,
        success_url: `${base}/track?code=${encodeURIComponent(code)}&paid={CHECKOUT_SESSION_ID}`,
        cancel_url: `${base}/order?unpaid=${encodeURIComponent(code)}`,
      },
      { stripeAccount: o.business.stripeAccountId },
    );
    await prismadb.order.update({ where: { id: o.id }, data: { stripeSessionId: session.id } });
    if (!session.url) throw new Error("Checkout session without a URL");
    return session.url;
  } catch (e) {
    logError(e, "Stripe checkout");
    await dropOrder(o.id);
    throw new OrderInputError("We couldn't open the payment page. Please try again.");
  }
}

/** An unpaid online order goes away without a trace: its deal or reward code is freed, no email. */
export async function dropOrder(orderId: string): Promise<void> {
  const r = await prismadb.order.updateMany({ where: { id: orderId, status: "AWAITING_PAYMENT" }, data: { status: "CANCELLED" } });
  if (!r.count) return;
  await releaseDiscount(orderId);
  await prismadb.order.delete({ where: { id: orderId } }); // items cascade
}

/** The guest pressed back on Stripe's page: expire the session so it can't be paid, then drop the order. */
export async function abandonCheckout(businessId: string, input: string): Promise<void> {
  const code = orderCode(input);
  if (!code) return;
  const o = await prismadb.order.findFirst({
    where: { businessId, status: "AWAITING_PAYMENT", orderNumber: { endsWith: `-${code}` } },
    select: { id: true, stripeSessionId: true, business: { select: { stripeAccountId: true } } },
  });
  if (!o) return;
  if (o.stripeSessionId && o.business.stripeAccountId) {
    try {
      await stripe().checkout.sessions.expire(o.stripeSessionId, {}, { stripeAccount: o.business.stripeAccountId });
    } catch (e) {
      // Already paid or expired: leave it to the webhook / sweep, which know what happened.
      logError(e, "Stripe checkout expire");
      return;
    }
  }
  await dropOrder(o.id);
}

// ---- Confirming payment: exactly once, from whichever of webhook / return / sweep comes first ----

/**
 * The one way an order becomes paid. Only the call that flips AWAITING_PAYMENT → PENDING releases
 * it (kitchen alert, email), so a webhook and a guest's return arriving together act once. createdAt
 * moves to now so the kitchen timer and auto-cancel clock start at payment.
 */
export async function markPaid(orderId: string, sessionId: string, intentId: string | null): Promise<boolean> {
  const now = new Date();
  const r = await prismadb.order.updateMany({
    where: { id: orderId, status: "AWAITING_PAYMENT", stripeSessionId: sessionId },
    data: { status: "PENDING", paymentStatus: "PAID", paymentMethod: "ONLINE", paidAt: now, stripePaymentIntentId: intentId, createdAt: now },
  });
  if (r.count !== 1) return false;
  await logOrderPayment(orderId, "Paid online");
  await releaseNewOrder(orderId);
  return true;
}

type SessionLike = { id: string; status: string | null; payment_status: string; payment_intent: string | { id: string } | null };
const intentOf = (s: SessionLike) => (typeof s.payment_intent === "string" ? s.payment_intent : s.payment_intent?.id ?? null);

/** Acts on what Stripe says about an order's checkout session. */
async function settle(orderId: string, session: SessionLike | null): Promise<void> {
  const act = sweepAction(session);
  if (act === "paid" && session) await markPaid(orderId, session.id, intentOf(session));
  else if (act === "drop") await dropOrder(orderId);
}

async function retrieveSession(sessionId: string, account: string): Promise<SessionLike | null> {
  try {
    return await stripe().checkout.sessions.retrieve(sessionId, {}, { stripeAccount: account });
  } catch (e) {
    if ((e as { code?: string }).code === "resource_missing") return null;
    throw e;
  }
}

/** The guest is back from Stripe (?paid=<session id>): confirm straight away instead of waiting for the webhook. */
export async function confirmReturn(businessId: string, input: string, sessionId: string): Promise<void> {
  const code = orderCode(input);
  if (!code || typeof sessionId !== "string" || !sessionId.startsWith("cs_")) return;
  const o = await prismadb.order.findFirst({
    where: { businessId, status: "AWAITING_PAYMENT", stripeSessionId: sessionId, orderNumber: { endsWith: `-${code}` } },
    select: { id: true, business: { select: { stripeAccountId: true } } },
  });
  if (!o?.business.stripeAccountId) return;
  try {
    const s = await retrieveSession(sessionId, o.business.stripeAccountId);
    if (sweepAction(s) === "paid") await settle(o.id, s); // never drop here: the guest may still be paying
  } catch (e) {
    logError(e, "Stripe return check");
  }
}

/** Orders whose checkout should have ended by now but nobody heard back about (webhook missed). */
export async function sweepAwaiting(businessId: string): Promise<void> {
  const before = new Date(Date.now() - (CHECKOUT_MINUTES + 1) * 60_000);
  const stale = await prismadb.order.findMany({
    where: { businessId, status: "AWAITING_PAYMENT", createdAt: { lt: before } },
    select: { id: true, stripeSessionId: true, business: { select: { stripeAccountId: true } } },
    take: 20,
  });
  for (const o of stale) {
    try {
      if (!o.stripeSessionId || !o.business.stripeAccountId) await dropOrder(o.id);
      else await settle(o.id, await retrieveSession(o.stripeSessionId, o.business.stripeAccountId));
    } catch (e) {
      logError(e, "Stripe sweep");
    }
  }
}

/** A verified webhook event from a connected account. Throws only on our own failures, so Stripe retries. */
export async function handleEvent(event: { type: string; account?: string | null; data: { object: any } }): Promise<void> {
  const act = eventAction(event);
  if (act.kind === "ignore") return;
  if (act.kind === "account") {
    await syncAccount(act.accountId);
    return;
  }
  if (act.kind === "refunded") {
    await prismadb.order.updateMany({
      where: { stripePaymentIntentId: act.intentId, paymentStatus: "PAID", business: { stripeAccountId: act.account } },
      data: { paymentStatus: "REFUNDED" },
    });
    return;
  }
  // The order must belong to the restaurant whose account sent this, and to this checkout.
  const o = await prismadb.order.findUnique({ where: { id: act.orderId }, select: { stripeSessionId: true, business: { select: { stripeAccountId: true } } } });
  if (!o || o.business.stripeAccountId !== act.account || o.stripeSessionId !== act.sessionId) return;
  if (act.kind === "paid") await markPaid(act.orderId, act.sessionId, act.intentId);
  else await dropOrder(act.orderId);
}

// ---- Refunds ----

/**
 * Refunds a cancelled order that was paid online, in full. The idempotency key makes a second call
 * (double click, auto-cancel racing a manual cancel) return the same refund instead of a new one.
 * Never throws: a failure is shown on the order and sent to the owner as a notification.
 */
export async function refundOrder(orderId: string): Promise<"refunded" | "failed" | "none"> {
  const o = await prismadb.order.findUnique({
    where: { id: orderId },
    select: { id: true, businessId: true, orderNumber: true, total: true, paymentStatus: true, paymentMethod: true, stripePaymentIntentId: true, business: { select: { stripeAccountId: true } } },
  });
  if (!o || refundDecision(o) === "none") return "none";
  try {
    if (!o.business.stripeAccountId) throw new Error("No Stripe account connected");
    await stripe().refunds.create({ payment_intent: o.stripePaymentIntentId! }, { stripeAccount: o.business.stripeAccountId, idempotencyKey: `refund-${o.id}` });
    await prismadb.order.updateMany({ where: { id: o.id, paymentStatus: "PAID" }, data: { paymentStatus: "REFUNDED" } });
    await logOrderPayment(o.id, "Refunded");
    return "refunded";
  } catch (e) {
    logError(e, "Stripe refund");
    const r = await prismadb.order.updateMany({ where: { id: o.id, paymentStatus: "PAID" }, data: { paymentStatus: "REFUND_FAILED" } });
    if (r.count) await notifyRefundFailed({ id: o.id, businessId: o.businessId, code: orderCode(o.orderNumber) ?? o.orderNumber, total: o.total });
    return "failed";
  }
}
