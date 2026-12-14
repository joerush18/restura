# Saved, actionable notifications — design

**Why:** alerts disappeared on refresh, the Notifications page started empty, and every new order opened a blocking pop-up plus a toast plus a sound.

**What it does**
- **Storage:** alerts live in the `notifications` table, one list per restaurant, with read/unread state.
- **What creates one:**
  - a new order;
  - a new booking;
  - a new review;
  - the auto-cancel rule.
- **Where it's created:** in the services (`order`, `booking`, `review`), so every entry point is covered. A failed alert never fails the order, booking or review that caused it.
- **Wording** (pure, tested: `lib/notifications/content.ts`):
  - "New order · Table 4 — 2× Jhol Momo, Masala Chiya · $71.40 · Saroj";
  - "Booking request · 4 guests — Sat 19 Dec, 7:30 pm · Saroj";
  - "Order auto-cancelled — #CODE for Saroj wasn't accepted within 10 minutes";
  - "New review · ★★★★★ — “quote…” · Mina".
- **Buttons while a decision is open:**
  - Accept (orders still pending);
  - Confirm and Decline (bookings still pending).
  - All of them go through one owner-checked action, `actOnNotification`. It only changes the order or booking if it's still pending, so a second tap is harmless.
- **Delivery:** the existing 30-second live check returns new alerts. The result is one toast, with the button, plus one sound per batch; the blocking pop-up is gone.
- **Bell:** the latest 6 alerts, a sound on/off toggle and "Mark all read". It refreshes when opened, so buttons vanish for orders already handled elsewhere.
- **Notifications page:**
  - filters: All, Unread, Orders, Bookings, Reviews;
  - alerts grouped by day;
  - "Load older" and "Clear all" (asks first).
  - The bell and the page keep their counts in step with each other.

**Choices**
- Notifications store plain order, booking and review IDs, with no database links between them. Deleting an order never fails or cascades; a missing target just hides the button.
- Rejected: building the list on the fly from orders, bookings and reviews. It can't keep per-alert read state, and it would need to scan three tables on every check.

**Not yet:** browser push notifications, emails to customers, and different sounds for each type.
