import { logNewOrder, logOrderStatus } from "@restura/services/activity.service";
import prismadb from "@restura/lib/prismadb";
import { paymentsEnabled } from "@restura/lib/payments/enabled";
import { OrderStatus } from "@prisma/client";
import { randomBytes } from "crypto";
import { DELIVERY_FEE, resolveTable, OrderInputError } from "@restura/lib/orders/price";
import { priceOrderItems, type ComboRef } from "@restura/services/pricing.service";
import { claimDiscount, discountFor, onBill, releaseDiscount } from "@restura/services/deal.service";
import { orderTotal } from "@restura/lib/deals/rules";
import { autoCutoffs } from "@restura/lib/orders/kitchen";
import { optionSummary, type Selection } from "@restura/lib/menu/options";
import { notifyCancelled, notifyOrder } from "@restura/services/notification.service";
import { emailForOrder } from "@restura/services/email.service";
import { loyaltyAfterDelivered } from "@restura/services/club.service";
import { can } from "@restura/lib/plans/features";
import { SHOWN } from "@restura/lib/orders/shown";
import { paymentPlan } from "@restura/lib/payments/rules";
import { openCheckout, refundOrder, sweepAwaiting } from "@restura/services/payment.service";
import { openBillId } from "@restura/services/bill.service";

export interface CreateOrderData {
  businessId: string;
  orderType: "DINE_IN" | "TAKEAWAY" | "DELIVERY";
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  deliveryAddress?: string;
  deliveryInstructions?: string;
  tableId?: string | null;
  /** A deal code or personal reward code the guest typed (optional). */
  code?: string | null;
  /** The signed-in club member's email, from the verified cookie (set by the route, never from the request body). */
  memberEmail?: string | null;
  /** Table guests only: "Pay at the counter" instead of paying now. */
  payAtCounter?: boolean;
  /** The site's origin (https://…), for Stripe's return links. Set by the route. */
  origin: string;
  /**
   * Counter mode only (set by an owner-checked server action, never by the public route): staff
   * ring up a round for a table (walk-ins are seated at one). pay = cash/card taken now ("pay when ordering").
   */
  staff?: { pay: "CASH" | "CARD" | null };
  // price is ignored (read from the menu); options = groupId → choice ids; note = "no onions"
  items: Array<{ menuId: string; quantity: number; price?: number; options?: Selection; note?: string; combo?: ComboRef }>;
}

/**
 * Places an order. Pickup and delivery (and table guests paying now) are created AWAITING_PAYMENT,
 * hidden from staff, and checkoutUrl is Stripe's page; payment.service releases them once paid.
 * Pay-at-counter and fully discounted orders go to the kitchen straight away.
 */
export async function createOrder(data: CreateOrderData): Promise<{ order: { id: string; orderNumber: string; total: number; discount: number; discountLabel: string | null; status: OrderStatus }; checkoutUrl: string | null }> {
  // No select: a server running an older Prisma client must still be able to take orders.
  const business = await prismadb.business.findUnique({ where: { id: data.businessId } });
  if (!business) throw new OrderInputError("Restaurant not found.");
  const staff = data.staff ?? null;
  // Pickup and delivery are website orders, always paid online: the counter is for guests who are here.
  if (staff && data.orderType !== "DINE_IN") throw new OrderInputError("The counter takes dine-in orders only.");
  const atEnd = business.dineInPayment === "AT_END";
  if (staff && !atEnd && staff.pay !== "CASH" && staff.pay !== "CARD") throw new OrderInputError("Choose cash or card.");
  // Only an explicit "off" pauses online ordering; a missing value never blocks orders. The counter keeps working.
  if (!staff && business.acceptingOrders === false) throw new OrderInputError("We're not taking online orders right now.");
  // Prices and availability come from the database, never from the client (options included).
  const priced = await priceOrderItems(data.businessId, data.items);
  const subtotal = priced.subtotal;
  const lines = priced.lines.map((l, k) => {
    const note = typeof data.items[k].note === "string" ? data.items[k].note!.trim().slice(0, 140) : "";
    const combo = priced.combos[k];
    return { ...l, options: priced.choices[k].chosen.length ? priced.choices[k].chosen : undefined, note: note || null, ...(combo ? { combo } : {}) };
  });
  // Table ordering is Pro. On Free a table link still works: the order just comes in without a table.
  const tableOrdering = can(business, "tableOrdering", new Date());
  const tables =
    data.orderType === "DINE_IN" && tableOrdering
      ? await prismadb.table.findMany({ where: { businessId: data.businessId, isActive: true }, select: { id: true, name: true } })
      : [];
  const tableId = resolveTable(data.orderType, tableOrdering ? data.tableId : null, tables);
  // The website only offers pickup and delivery; dine-in comes from a table's QR code (Pro).
  if (staff && !tableId) throw new OrderInputError("Choose a table.");
  if (!staff && data.orderType === "DINE_IN" && !tableId) throw new OrderInputError("Dine-in orders are placed from the QR code on your table.");
  const deliveryCharge = data.orderType === "DELIVERY" ? DELIVERY_FEE : 0;
  const quoteInput = { orderType: data.orderType, items: data.items, code: data.code, email: data.customerEmail, phone: data.customerPhone, memberEmail: data.memberEmail };
  // The last part is the code customers track with, so it must be unguessable.
  const orderNumber = `ORD-${Date.now()}-${randomBytes(5).toString("hex").toUpperCase()}`;

  // One discount, worked out again here (the quote is never trusted) and claimed in the same
  // transaction as the order: if the last use was just taken, try the next best (at most 3 times).
  const order = await prismadb.$transaction(async (tx) => {
    const skip = new Set<string>();
    // On a bill, the deal is chosen when the bill is paid (services/bill.service.ts), not per order.
    const noDeal = { discount: 0, label: null, dealId: null, rewardCodeId: null };
    let d = onBill(data.orderType, business.dineInPayment) && tableId ? noDeal : await discountFor(business, priced, quoteInput, tx, skip);
    for (let i = 0; i < 3 && (d.dealId || d.rewardCodeId); i++) {
      if (await claimDiscount(tx, d)) break;
      skip.add((d.dealId ?? d.rewardCodeId)!);
      d = await discountFor(business, priced, quoteInput, tx, skip);
      if (i === 2) d = { ...d, discount: 0, label: null, dealId: null, rewardCodeId: null };
    }
    const total = orderTotal(subtotal, d.discount, deliveryCharge);
    // Decided on the server's own total: the browser's choice only matters for table guests.
    // Staff orders never go online: paid at the counter now, or on the bill at the end.
    const plan = staff ? "counter" : paymentPlan({ orderType: data.orderType, payAtCounter: data.payAtCounter === true, total, stripeReady: business.stripeReady, paymentsOn: paymentsEnabled(), dineInAtEnd: atEnd });
    if (typeof plan !== "string") throw new OrderInputError(plan.error);
    // "Pay at the end": the round joins the table's open bill, settled before the guests leave.
    const billId = data.orderType === "DINE_IN" && atEnd && tableId ? await openBillId(tx, { businessId: data.businessId, tableId }) : null;
    const paidNow = staff && !atEnd ? staff.pay : null;
    const created = await tx.order.create({
      data: {
        orderNumber,
        orderType: data.orderType,
        subtotal,
        deliveryCharge,
        discount: d.discount,
        discountLabel: d.label,
        dealId: d.dealId,
        rewardCodeId: d.rewardCodeId,
        total,
        // Staff placed it, so the kitchen needn't accept it (and it never auto-cancels).
        status: staff ? "CONFIRMED" : plan === "online" ? "AWAITING_PAYMENT" : "PENDING",
        ...(paidNow ? { paymentStatus: "PAID" as const, paymentMethod: paidNow, paidAt: new Date() } : plan === "free" && !billId ? { paymentStatus: "PAID" as const, paidAt: new Date() } : {}),
        customerName: data.customerName,
        customerEmail: data.customerEmail,
        customerPhone: data.customerPhone,
        deliveryAddress: data.deliveryAddress,
        deliveryInstructions: data.deliveryInstructions,
        businessId: data.businessId,
        tableId,
        billId,
        orderItems: {
          create: lines,
        },
      },
      include: { orderItems: { include: { menu: true } } },
    });
    if (d.rewardCodeId) await tx.rewardCode.update({ where: { id: d.rewardCodeId }, data: { orderId: created.id } });
    return created;
    // Prisma's 5s default is too tight for a slow or waking database (as for settling a bill).
  }, { timeout: 15_000 });
  if (order.status === "AWAITING_PAYMENT") {
    return { order, checkoutUrl: await openCheckout(order.id, data.origin) };
  }
  await releaseNewOrder(order.id, staff ? "waiter" : undefined);
  return { order, checkoutUrl: null };
}

/** A new order reaches the restaurant: kitchen alert and the guest's "order received" email. */
/** source: who sent it, for the Activity log (default: a table's QR code, or the website). */
export async function releaseNewOrder(orderId: string, source?: "qr" | "waiter" | "web"): Promise<void> {
  const order = await prismadb.order.findUnique({
    where: { id: orderId },
    include: { orderItems: { include: { menu: true } }, table: { select: { name: true } } },
  });
  if (!order) return;
  await notifyOrder({
    ...order,
    tableName: order.table?.name ?? null,
    items: order.orderItems.map((i) => {
      const detail = optionSummary(i.options, i.note);
      return { title: detail ? `${i.menu.title} (${detail})` : i.menu.title, quantity: i.quantity };
    }),
  });
  await emailForOrder(order.id, "created");
  await logNewOrder(order.id, source ?? (order.tableId ? "qr" : "web"));
}

/**
 * Automatic status rules, applied whenever someone looks (dashboard poll or a
 * customer's tracker) instead of on a timer: Vercel has no always-on worker.
 */
export async function applyOrderRules(businessId: string) {
  await sweepAwaiting(businessId); // paid or abandoned checkouts the webhook never told us about
  const { cancelPendingBefore, finishReadyBefore } = autoCutoffs(new Date());
  // updatedAt = when it was marked ready. Delivery stays until "Sent out".
  // One by one and still-READY only, so each finished order gets its email exactly once.
  const done = await prismadb.order.findMany({
    where: { businessId, status: "READY", orderType: { not: "DELIVERY" }, updatedAt: { lt: finishReadyBefore } },
    select: { id: true },
    take: 50,
  });
  for (const o of done) {
    const r = await prismadb.order.updateMany({ where: { id: o.id, status: "READY" }, data: { status: "DELIVERED" } });
    if (r.count) {
      await logOrderStatus(o.id, "DELIVERED", true);
      await emailForOrder(o.id, "DELIVERED");
      await loyaltyAfterDelivered(o.id);
    }
  }

  // Cancel one by one, still-pending only, so two dashboards polling at once
  // can't both cancel (and alert about) the same order.
  const overdue = await prismadb.order.findMany({
    where: { businessId, status: "PENDING", createdAt: { lt: cancelPendingBefore } },
    select: { id: true, businessId: true, orderNumber: true, customerName: true },
    take: 50,
  });
  const cancelled = [];
  for (const o of overdue) {
    const r = await prismadb.order.updateMany({ where: { id: o.id, status: "PENDING" }, data: { status: "CANCELLED" } });
    if (r.count) {
      cancelled.push(o);
      await logOrderStatus(o.id, "CANCELLED", true);
      await releaseDiscount(o.id);
      await refundOrder(o.id);
      await emailForOrder(o.id, "CANCELLED");
    }
  }
  await notifyCancelled(cancelled);
}

export async function getOrdersByBusiness(businessId: string) {
  return prismadb.order.findMany({
    where: { businessId, ...SHOWN },
    include: {
      orderItems: { include: { menu: true } },
      table: { select: { name: true } },
      bill: { select: { status: true, name: true, table: { select: { name: true } } } },
    },
    orderBy: { createdAt: "desc" },
  });
}

/** How many different people have ordered (by email), without loading the orders. */
export async function countGuests(businessId: string) {
  const groups = await prismadb.order.groupBy({ by: ["customerEmail"], where: { businessId, ...SHOWN } });
  return groups.length;
}

export async function getOrderById(id: string) {
  return prismadb.order.findUnique({
    where: { id },
    include: { orderItems: { include: { menu: true } }, business: true },
  });
}

export async function updateOrderStatus(id: string, status: OrderStatus) {
  const order = await prismadb.order.update({ where: { id }, data: { status } });
  await logOrderStatus(id, status);
  if (status === "CANCELLED") {
    await releaseDiscount(id);
    await refundOrder(id); // paid online: full refund before the email, so it can say so
  }
  await emailForOrder(id, status);
  if (status === "DELIVERED") await loyaltyAfterDelivered(id);
  return order;
}
