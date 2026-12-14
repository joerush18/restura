# Order automation and customer tracking — design

**Why:** staff shouldn't babysit every status, and customers should see where their order is without calling.

**Decided with the owner**
- A person accepts each order (no auto-accept). Flow: New → Accept → Start cooking → Ready → Done.
- Customers can copy their order code and follow it on a "Track your order" page.

**Rules (constants in `lib/orders/kitchen.ts`)**
- Pending and not accepted within 10 min → cancelled.
- Ready for 15 min → done, for dine-in and pickup. Delivery stays until staff tap "Sent out".
- "Taking online orders" switch on the kitchen board (`Business.acceptingOrders`). When off, the storefront says so and the API refuses orders.

**How the rules run:** applied whenever someone looks: the dashboard's 30s live check (`getActivitySince`) and the customer tracker (`trackOrder`). No cron, because Vercel has no always-on worker.
Limit: if nobody has a dashboard or tracker open, statuses update the next time someone does.

**Tracking**
- The code is the last part of the order number: 10 random hex characters from `crypto`, so codes can't be guessed.
- `/restaurant/<id>/track?code=…` accepts a code, `#code` or the whole link.
- It refreshes every 15s while the tab is visible and the order is still in progress.
- It shows status, items, total, table and the customer's first name, but no phone, email or address.
- This browser's last 5 order codes are kept in localStorage and listed on the page.

**Approaches considered**
- Vercel cron: rejected. The free plan only runs once a day.
- An always-on worker: rejected. It would mean new hosting.
- Apply the rules whenever someone looks: chosen. It's free and up to date whenever anyone is watching.

**Not in this piece**
- Booking no-show and auto-complete rules: they need the "seated" state from the floor-plan work.
- Saved and actionable notifications: next piece.
