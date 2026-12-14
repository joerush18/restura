# Kitchen board + dine-in tables — design (approved 2026-12-15)

## Intent
Give the kitchen one screen showing what to cook next and what's late, and tie
dine-in orders to their table so staff know where food goes.

## Goals
- Kitchen board: New (PENDING+CONFIRMED) / Cooking (PREPARING) / Ready (READY).
  Ticket: short order #, age, big Table N / Takeaway / Delivery label, items with
  quantities, delivery instructions. One button advances: Start cooking → Ready →
  Done (DELIVERED). Cancel in a small menu. Late: amber past longest item prep
  time, red 10+ min over. Live via LiveFeed; Full screen button.
- `Order.tableId` (optional). Storefront Dine-in requires choosing an active table
  (when the restaurant has any); `?table=<id>` preselects. Server validates the
  table belongs to the business and is active.
- Table Status page: tables with an active dine-in order show it and its age.
- Security: order status changes owner-only; table-status API stops exposing
  customer names publicly.

## Non-goals
Ticket printing, QR kit, per-item kitchen status, stations.

## Approaches
1. **New nullable `tableId` on Order + board reading existing statuses (chosen).**
   Smallest schema change; statuses already model the kitchen flow.
2. Store table name as text on the order: no FK, breaks when tables are renamed.
3. Separate KitchenTicket model: duplicates order state for no gain.
