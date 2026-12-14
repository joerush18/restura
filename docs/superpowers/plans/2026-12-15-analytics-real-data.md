# Analytics on Real Data Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace every demo figure on the Analytics page with numbers computed from the restaurant's real orders and reviews.

**Architecture:** A pure function aggregates plain order/review rows into a small `Analytics` object (unit-tested with Node's test runner). An owner-checked server action loads the rows for the current and previous period and calls it. A client view renders tiles and charts and refetches on the live feed's `ordersVersion`.

**Tech Stack:** Next 14 server actions, Prisma, recharts 2, Tailwind + dashboard tokens, `node --test` (Node 26 strips TS types natively).

**Spec:** `docs/superpowers/specs/2026-12-15-analytics-real-data-design.md`

## Global Constraints
- Periods: `today | 7d | 30d | 90d`; default `7d`.
- Cancelled orders (`status === "CANCELLED"`) excluded from revenue, order count, AOV, dishes, categories, hours, types, repeat customers.
- Commission estimate rate: `0.25`, labelled "estimate".
- Customer identity: lower-cased email, else phone digits; neither → not counted.
- Owner check (`isOwner` from `lib/auth/owner.ts`) before any query; no new dependencies.
- Charts use `hsl(var(--chart-N))` / `--primary` tokens; one axis; tooltip on every chart.

## Review Focus
- Restaurant with zero orders in the period → all tiles 0, charts show an empty state, no NaN/Infinity (AOV, % change with previous = 0).
- Previous period 0 and current > 0 → change shown as "New", not "+Infinity%".
- Order item whose dish was deleted / has no category → counted under "Uncategorised", not dropped or crashing.
- Browser in a non-UTC timezone → "Today" and hour buckets use the owner's local day (offset passed from the browser).
- Same customer with different email casing → counted once.

---

### Task 1: Pure aggregation

**Files:**
- Create: `lib/analytics/aggregate.ts`
- Test: `lib/analytics/aggregate.test.mts`

**Interfaces:**
- Produces:
  - `type Period = "today" | "7d" | "30d" | "90d"`
  - `periodRange(period: Period, now: Date, tzOffsetMin: number): { start: Date; end: Date; prevStart: Date }` — `today` = local midnight→now, prev = yesterday same span; `Nd` = now−N days→now, prev = the N days before.
  - `type OrderRow = { createdAt: Date; total: number; status: string; orderType: string; customerEmail: string | null; customerPhone: string | null; items: { quantity: number; total: number; title: string; category: string | null }[] }`
  - `aggregate(input: { period: Period; tzOffsetMin: number; current: OrderRow[]; previous: OrderRow[]; ratings: number[]; prevRatings: number[] }): Analytics`
  - `type Analytics = { kpis: { revenue: Kpi; orders: Kpi; aov: Kpi; rating: Kpi }; trend: { label: string; revenue: number }[]; categories: { name: string; revenue: number }[]; hours: { hour: number; orders: number }[]; types: { type: string; orders: number }[]; topDishes: { title: string; quantity: number; revenue: number }[]; repeatRate: number | null; kept: number }`, `type Kpi = { value: number; change: number | null }` (`change` = fraction, null when previous is 0).

- [ ] **Step 1: Write failing tests** in `aggregate.test.mts` (import `./aggregate.ts`):
  - `excludes cancelled`: 2 orders (40 DELIVERED, 60 CANCELLED) → `kpis.revenue.value === 40`, `kpis.orders.value === 1`.
  - `change vs previous`: current revenue 150, previous 100 → `kpis.revenue.change === 0.5`; previous empty → `change === null`.
  - `empty period`: no orders → `kpis.aov.value === 0`, `repeatRate === null`, `trend` all zero, no NaN anywhere (`JSON.stringify` has no `null` in numbers except allowed fields).
  - `repeat customers case-insensitive`: emails `A@x.com`, `a@x.com`, `b@x.com` → `repeatRate === 0.5`.
  - `uncategorised`: item with `category: null` → `categories` contains `{ name: "Uncategorised" }`.
  - `trend buckets`: `7d` → 7 entries; `today` → 24 entries.
  - `kept`: revenue 100 → `kept === 25`.
  - `topDishes`: sorted by quantity desc, max 5.
- [ ] **Step 2:** `node --test lib/analytics/aggregate.test.mts` → FAIL (module missing).
- [ ] **Step 3:** Implement `aggregate.ts` (no imports; local time = UTC + `-tzOffsetMin`, matching `Date.getTimezoneOffset()`).
- [ ] **Step 4:** Re-run → all PASS. `npx tsc --noEmit` clean.

### Task 2: Owner-checked server action

**Files:**
- Create: `actions/analytics/action.ts`

**Interfaces:**
- Consumes: Task 1 `periodRange`, `aggregate`, `OrderRow`, `Period`.
- Produces: `getAnalytics(businessId: string, period: Period, tzOffsetMin: number): Promise<Analytics>`; `getAnalyticsCsv(businessId: string, period: Period, tzOffsetMin: number): Promise<string>` (columns: Order #, Date, Status, Type, Customer, Items, Total).

- [ ] **Step 1:** Implement: `isOwner` else throw `"Not allowed"`; validate `period` against the four values; one `order.findMany` for `createdAt >= prevStart` selecting only needed fields + `orderItems { quantity, total, menu { title, categories { title } } }`; split by `start`; `review.findMany` ratings with `createdAt` same split; map to `OrderRow` (first category or null; deleted dish title → "Removed item").
- [ ] **Step 2:** CSV: quote every field, double inner quotes.
- [ ] **Step 3:** Verify in a scratch copy with an owner bypass: real business returns numbers consistent with its 8 orders; signed-out call throws.

### Task 3: Analytics view

**Files:**
- Create: `components/dashboard/analytics/AnalyticsView.tsx`, `components/dashboard/analytics/charts.tsx`
- Modify: `app/(dashboard)/[restaurantId]/(routes)/analytics/page.tsx` (render `<AnalyticsView />`; drop all mock data)

**Interfaces:**
- Consumes: Task 2 actions; `useLiveFeed().ordersVersion`; `useBusiness().businessId`.

- [ ] **Step 1:** View: period segmented control (default `7d`), 4 KPI tiles (change shows ↑/↓ % or "New"/"—"), "Kept vs. delivery apps" tile with "Estimate at 25% typical app commission", repeat-customers tile, revenue trend (area), categories (horizontal bars), busiest hours (columns), order types (bars), top dishes list, Download CSV button (Blob + `a[download]`), loading skeletons, empty states.
- [ ] **Step 2:** `npx tsc --noEmit` and `npx next lint` clean.
- [ ] **Step 3:** Render in scratch copy (light + dark, 1280 and 390 wide); check no overlap, tooltips work, CSV downloads.
