# Analytics on real data — design (approved 2026-12-15)

## Intent
The Analytics page shows hard-coded demo numbers (`mockOrders`, fixed revenue,
fake dishes). Replace every figure with the restaurant's real orders and reviews
so the owner sees at a glance whether the business is growing and what sells.
The "kept vs. delivery apps" figure doubles as Restura's sales pitch.

## Goals
- Period switcher: Today / 7 days (default) / 30 days / 90 days.
- KPI tiles: revenue, orders, average order value, average rating — each vs the
  previous period of equal length. Cancelled orders excluded from revenue/orders.
- Charts: revenue over time (hourly for Today, daily otherwise), sales by
  category, busiest hours, order-type split (dine-in / takeaway / delivery).
- Top 5 dishes by quantity and revenue.
- Repeat customers: share of customers (email, else phone) with >1 order in period.
- "Kept vs. delivery apps": revenue × 25%, labelled as an estimate.
- Download: CSV of the period's orders.
- Refreshes with the live feed (`ordersVersion`).

## Non-goals
Per-dish ratings (reviews aren't linked to dishes), goals/targets, custom date
ranges, configurable commission rate.

## Anti-goals
Any number that isn't derived from real data. Leaking another restaurant's data
(server action must check ownership).

## Constraints
Next 14 server actions + Prisma; owner check via `lib/auth/owner.ts`; existing
chart components and dashboard design tokens; no new dependencies.

## Approaches
1. **Server action returns pre-aggregated numbers (chosen).** One owner-checked
   action loads the period's orders (+ previous period, items, categories) and
   reviews, aggregates in JS, returns a small object. Small payload, data stays
   on the server, easy to reason about.
2. Client aggregates over `getDashboardOrders`: reuses an existing action but
   ships every order ever to the browser and duplicates date logic in UI.
3. SQL `GROUP BY` via `$queryRaw`: fastest at scale, but more code and raw SQL
   for volumes a single restaurant won't reach. Upgrade path if needed.

## Left to the builder
Exact layout/visual treatment (follow dashboard tokens, dataviz rules), how
existing chart components are reused or replaced, timezone = browser-local via
an offset passed to the action.
