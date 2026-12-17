// Run: node --test lib/email/templates.test.mts
import { test } from "node:test";
import assert from "node:assert/strict";
import { BRAND_COLORS, renderEmail } from "./templates.ts";
import { EMAIL_KINDS } from "./rules.ts";

const brand = {
  name: "Joey's Kitchen", logo: "https://img.example/logo.png", address: "7 Campbell Pde", phone: "0400 000 000",
  color: BRAND_COLORS.tomato, siteUrl: "https://restura.app", businessId: "biz1",
};
const order = {
  type: "order" as const, orderNumber: "ORD-1797-B90HP9F0B", customerName: "Sam", orderType: "TAKEAWAY",
  items: [{ title: "Momo", qty: 2, price: 9.5 }], subtotal: 19, deliveryCharge: 0, total: 19, status: "PENDING",
  unsubscribeUrl: "https://restura.app/api/email/unsubscribe?b=biz1&e=sam%40x.co&t=abc",
};
const booking = {
  type: "booking" as const, bookingNumber: "BK1", customerName: "Sam", date: "2026-12-24", startTime: "19:00",
  endTime: "21:00", guests: 4, specialRequests: "Window seat", unsubscribeUrl: order.unsubscribeUrl,
};

const club = {
  type: "club" as const, customerName: "Sam",
  reward: { code: "JOEY-7KQ2XM", text: "$10 off your next order", expires: "2027-01-15", why: "LOYALTY" },
};

test("every kind renders a subject, html and text", () => {
  for (const { id } of EMAIL_KINDS) {
    const data = id === "reward-ready" ? club : id.startsWith("order") || id === "review-request" ? order : booking;
    const r = renderEmail(id, brand, data);
    assert.ok(r.subject && r.html.includes("<html") && r.text.length > 20, id);
  }
});

test("guest text is escaped", () => {
  const r = renderEmail("order-received", brand, { ...order, customerName: "<script>x</script>" });
  assert.ok(!r.html.includes("<script>"));
  assert.ok(r.html.includes("&lt;script&gt;"));
});

test("order received links to the tracker with the order code", () => {
  const r = renderEmail("order-received", brand, order);
  assert.ok(r.html.includes("https://restura.app/restaurant/biz1/track?code=ORD-1797-B90HP9F0B"));
  assert.ok(r.subject.includes("B90HP9F0B"));
  assert.ok(r.html.includes("$19.00"));
});

test("review request has the review link and an unsubscribe link", () => {
  const r = renderEmail("review-request", brand, order);
  assert.ok(r.html.includes("https://restura.app/restaurant/biz1/review"));
  assert.ok(r.html.includes("api/email/unsubscribe?b=biz1&amp;e=sam%40x.co&amp;t=abc"));
  assert.ok(r.text.includes("Unsubscribe"));
});

test("only the review request carries an unsubscribe link", () => {
  assert.ok(!renderEmail("booking-confirmed", brand, booking).html.includes("unsubscribe"));
});

test("no logo: the name is the heading", () => {
  const r = renderEmail("booking-confirmed", { ...brand, logo: null }, booking);
  assert.ok(!r.html.includes("<img"));
  assert.ok(r.html.includes("Joey&#39;s Kitchen"));
  assert.match(r.subject, /You're booked — .*24.* at 7:00 pm/);
});

test("orders with a discount show the discount line", () => {
  const r = renderEmail("order-received", brand, { ...order, subtotal: 19, discount: 4, discountLabel: "WELCOME10", total: 15 });
  assert.ok(r.html.includes("Discount (WELCOME10)"));
  assert.ok(r.html.includes("−$4.00"));
  assert.ok(r.text.includes("Discount (WELCOME10) −$4.00"));
});

test("review requests can carry a come-back code", () => {
  const r = renderEmail("review-request", brand, { ...order, comeBack: { code: "JOEY-7KQ2", text: "10% off your next order", expires: "2027-01-15" } });
  assert.ok(r.html.includes("JOEY-7KQ2"));
  assert.ok(r.html.includes("10% off your next order"));
  assert.ok(r.text.includes("JOEY-7KQ2"));
  assert.ok(!renderEmail("review-request", brand, order).html.includes("next order"));
});

test("the club sign-in code email shows the code and nothing to click", () => {
  const r = renderEmail("club-code", brand, { type: "club", customerName: "", code: "482913" });
  assert.ok(r.subject.includes("482913"));
  assert.ok(r.html.includes("482913") && r.text.includes("482913"));
  assert.ok(r.text.includes("10 minutes"));
  assert.ok(!r.html.includes("<a href=\"https://restura.app/restaurant"));
});

test("reward ready shows the code, what it is and why", () => {
  const r = renderEmail("reward-ready", brand, club);
  assert.ok(r.html.includes("JOEY-7KQ2XM") && r.text.includes("JOEY-7KQ2XM"));
  assert.ok(r.html.includes("$10 off your next order"));
  assert.ok(/stamp|loyalty/i.test(r.html));
  assert.ok(r.html.includes("https://restura.app/restaurant/biz1/club"));
});

test("a cancelled order paid online says it was refunded", () => {
  const r = renderEmail("order-cancelled", brand, { ...order, refunded: true });
  assert.match(r.text, /has been refunded/);
  assert.match(r.text, /5–10 business days/);
  assert.doesNotMatch(r.text, /you won't be charged/);
  const plain = renderEmail("order-cancelled", brand, order);
  assert.doesNotMatch(plain.text, /refunded/);
});

test("the staff invite names the restaurant, the role and the join link", () => {
  const link = "https://restura.app/join/abc123";
  const r = renderEmail("staff-invite", brand, { type: "staff-invite", customerName: "", roleName: "Floor staff", link, inviterName: "Saroj" });
  assert.equal(r.subject, "Join Joey's Kitchen on Restura");
  for (const part of ["Joey's Kitchen", "Floor staff", link, "7 days"]) assert.ok(r.text.includes(part), part);
  assert.ok(r.html.includes(link));
  assert.ok(!r.html.includes("unsubscribe"));
});
