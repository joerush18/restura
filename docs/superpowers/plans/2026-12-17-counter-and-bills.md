# Counter Mode and Table Bills Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Staff ring up dine-in orders from the dashboard. Each table or walk-in party runs one open bill that is settled once in cash or card, and a per-restaurant setting picks "pay at the end" or "pay when ordering".

**Architecture:**
- A new `Bill` model; orders link to it with an optional `billId`.
- Pure rules in `lib/bills/rules.ts`, tested with node:test.
- `services/bill.service.ts` opens, settles and reads bills.
- `createOrder` gains a staff path, so counter orders reuse the same pricing, options and deals.
- New dashboard UI: a Counter page, a bill section in the floor plan's table sheet, and a setting in Restaurant details.

**Tech Stack:** Next 14 App Router, Prisma 5 on Postgres (Neon, `db push`), Clerk (`requireOwner`), Tailwind with shadcn/ui, node:test for `lib/` modules.

**Spec:** `docs/superpowers/specs/2026-12-17-counter-and-bills-design.md`

## Global Constraints
- Use `@restura/` imports. `lib/` modules never import each other, so node tests can load them directly (tests import `./x.ts`).
- **Pickup and delivery are website orders, paid online only.** Counter mode creates `DINE_IN` orders only.
- Settings values: `DineInPayment { AT_END ON_ORDER }`, default `AT_END`. UI labels: "Pay at the end" and "Pay when ordering".
- Bill statuses: `BillStatus { OPEN PAID }`. Payment methods reuse `PaymentMethod` (`CASH`, `CARD`).
- Copy is fixed by the spec:
  - QR order page with AT_END: "Order more anytime, and pay before you leave.";
  - QR order page with ON_ORDER: "Please pay at the counter.";
  - Guests left on an unpaid table: "This table hasn't paid yet.", with buttons "Settle bill" and "Leave anyway".
- Counter orders are created with status `CONFIRMED`, so no 10-minute auto-cancel. Their email is "", so no guest email is sent.
- Everything owner-only uses `requireOwner` or `isOwner`. The public `/api/orders` route keeps its rule: "Dine-in orders are placed from the QR code on your table."
- UI: controls rounded-full, boxes rounded-2xl, `Busy` inside busy buttons, dashboard theme tokens (not the storefront `night-*` tokens).
- Database changes go through `npx prisma db push`, only after the owner approves the SQL preview.
- Checks after every task: `npx tsc --noEmit`, `npx next lint`, and `for f in $(find lib -name "*.test.mts"); do node --test $f; done`.

## Review Focus
1. **Two staff taps at once** on the first round of a fresh table: both must land on one open bill, never two. Covered by a transaction advisory lock in Task 2, and a manual check in Task 6.
2. **Settling twice**, or settling while a new round arrives: settle only touches an OPEN bill. A round placed after settling opens a new bill. Task 2.
3. **Cancelled rounds** never count towards the bill total and are never marked paid. Tests in Task 1, applied in Task 2.
4. **A QR guest order on an AT_END table** must join the open bill with no payment step, even after online payments are switched on. The `paymentPlan` test in Task 1.
5. **Free plan:**
   - tables are Pro (`tableOrdering` and `floor`), so on Free the counter offers Walk-in only;
   - the server ignores a `tableId` on Free, as `createOrder` already does;
   - a walk-in bill still works. Task 3.

---

### Task 1: Schema and pure rules

**Files:**
- Modify: `prisma/schema.prisma`
- Create: `lib/bills/rules.ts`, `lib/bills/rules.test.mts`
- Modify: `lib/payments/rules.ts`, `lib/payments/rules.test.mts`

**Interfaces:**
- Produces:
  - Prisma `Bill`: `id String @id @default(uuid())`, `businessId`, `business` relation (onDelete Cascade), `tableId String?` with a `table` relation (onDelete SetNull), `name String?`, `status BillStatus @default(OPEN)`, `paymentMethod PaymentMethod?`, `paidAt DateTime?`, `createdAt`, `updatedAt`, `orders Order[]`, and `@@index([businessId, status])` and `@@index([tableId, status])`.
  - `Order.billId String?` with a `bill` relation (onDelete SetNull) and `@@index([billId])`.
  - `Business.dineInPayment DineInPayment @default(AT_END)`, plus back-relations on Business and Table.
  - `billTotal(rounds: { total: number; status: string }[]): number`: sums non-`CANCELLED` totals, rounded to cents.
  - `billRounds<T extends { status: string }>(rounds: T[]): T[]`: drops `CANCELLED` and `AWAITING_PAYMENT`.
  - `billLabel(b: { tableName: string | null; name: string | null }): string`: the table name, or `Walk-in · <name>`, or `Walk-in`.
  - `paymentPlan` gains `dineInAtEnd: boolean`. When it's true, `DINE_IN` with a total above 0 returns `"counter"`, even with payments on.

- [ ] **Step 1: Write failing tests** in `lib/bills/rules.test.mts`:
  - `billTotal([{total:12.5,status:"CONFIRMED"},{total:7.25,status:"CANCELLED"},{total:3.1,status:"READY"}]) === 15.6`;
  - `billTotal([]) === 0`;
  - `billRounds` keeps CONFIRMED and READY and drops CANCELLED and AWAITING_PAYMENT;
  - `billLabel({tableName:"T4",name:null}) === "T4"`;
  - `billLabel({tableName:null,name:"Sam"}) === "Walk-in · Sam"`;
  - `billLabel({tableName:null,name:null}) === "Walk-in"`.

  In `lib/payments/rules.test.mts`, add `dineInAtEnd: false` to `base` and add the test "pay-at-the-end tables never pay when ordering":
  - `paymentPlan({...base, orderType:"DINE_IN", dineInAtEnd:true}) === "counter"`, with payments on and Stripe ready;
  - `paymentPlan({...base, orderType:"TAKEAWAY", dineInAtEnd:true}) === "online"`.
- [ ] **Step 2: Run them.** `node --test lib/bills/rules.test.mts` and `node --test lib/payments/rules.test.mts`. Expected: FAIL (module missing, or a new assertion fails).
- [ ] **Step 3: Implement** `lib/bills/rules.ts`, and in `paymentPlan` add, straight after the `!paymentsOn` line: `if (i.orderType === "DINE_IN" && i.dineInAtEnd) return "counter";`. Update the `paymentPlan` call in `services/order.service.ts` to pass `dineInAtEnd: business.dineInPayment === "AT_END"`; this stays a type error until Step 6 regenerates the client.
- [ ] **Step 4: Run the tests again.** Expected: PASS.
- [ ] **Step 5: Edit `prisma/schema.prisma`** with the models above.
- [ ] **Step 6: Preview and apply the database change.** Run `npx prisma migrate diff --from-schema-datasource prisma/schema.prisma --to-schema-datamodel prisma/schema.prisma --script` to get the SQL, and show it to the owner with AskUserQuestion. Only after approval run `npx prisma db push`, then `npx prisma generate`. Expected: "Your database is now in sync", with no data-loss warning, since the change only adds things.
- [ ] **Step 7: Run tsc, lint and the full tests.** Expected: clean, and all tests pass.

### Task 2: The bill service and bills on QR orders

**Files:**
- Create: `services/bill.service.ts`
- Modify: `services/order.service.ts`

**Interfaces:**
- Consumes: Task 1's models and rules.
- Produces:
  - `openBillId(tx: Prisma.TransactionClient, b: { businessId: string; tableId: string | null; name: string | null; billId?: string | null }): Promise<string>`:
    - if `billId` is given, it must be OPEN and belong to the restaurant, otherwise it throws `OrderInputError("That bill is already closed.")`;
    - with a table, it first runs `SELECT pg_advisory_xact_lock(hashtext(<tableId>))` through `tx.$executeRaw`, then finds the OPEN bill for the table or creates one;
    - without a table, it always creates a new walk-in bill with `name`.
  - `settleBill(billId: string, method: "CASH" | "CARD"): Promise<{ ok: boolean }>`, in one transaction:
    - `bill.updateMany({ where: {id, status:"OPEN"}, data: {status:"PAID", paymentMethod, paidAt} })`;
    - if count is 0, return `{ok:false}`;
    - otherwise `order.updateMany({ where: {billId, status: {notIn:["CANCELLED","AWAITING_PAYMENT"]}, paymentStatus:"UNPAID"}, data: {paymentStatus:"PAID", paymentMethod, paidAt} })`.
  - `BillView = { id; label; status; total; paidAt; method; rounds: { id; orderNumber; status; total; createdAt; items: { title; quantity; detail }[] }[] }`.
  - `billView(billId)`, `openBillForTable(tableId): Promise<BillView | null>` and `openBills(businessId): Promise<BillView[]>`, each built with `billRounds`, `billTotal` and `billLabel`.
- `createOrder`: inside the transaction, when `orderType === "DINE_IN"` and `business.dineInPayment === "AT_END"`, set `billId: await openBillId(tx, …)` on the new order.

- [ ] **Step 1: Implement** the service and the `createOrder` hook. Only orders that reach `PENDING` or `CONFIRMED` join a bill; `AWAITING_PAYMENT` can't happen for AT_END dine-in, per Task 1's rule.
- [ ] **Step 2: Add a source-scan test** `lib/bills/settle.test.mts`. It reads `services/bill.service.ts` and asserts that `settleBill` contains `status: "OPEN"` in its bill `updateMany`, and `notIn: ["CANCELLED", "AWAITING_PAYMENT"]` in its order update. Watch it fail before Step 1 lands, if it's written first; otherwise temporarily break the string to see it fail.
- [ ] **Step 3: Run tsc, lint and the full tests.** Expected: clean.

### Task 3: Placing counter orders

**Files:**
- Modify: `services/order.service.ts`
- Create: `actions/counter/action.ts`

**Interfaces:**
- `CreateOrderData` gains `staff?: { pay: "CASH" | "CARD" | null; walkInName?: string | null; billId?: string | null }`. Only server actions set it; `app/api/orders/route.ts` never forwards it, so check that route.
- In `createOrder`, when `data.staff` is set:
  - `orderType` must be `"DINE_IN"`, otherwise throw `OrderInputError("The counter takes dine-in orders only.")`;
  - skip the "placed from the QR code" error when there's no table;
  - `status: "CONFIRMED"`;
  - with AT_END, join the bill (`billId`, the table, or a new walk-in bill named `walkInName`) and leave it unpaid;
  - with ON_ORDER, `staff.pay` is required (otherwise `OrderInputError("Choose cash or card.")`), and the order gets `paymentStatus "PAID"`, `paymentMethod` and `paidAt`;
  - skip `paymentPlan`, since staff orders never go online.
  - `releaseNewOrder` still runs, for the kitchen alert. The email is skipped because `customerEmail` is "". Check that `deliver` drops an empty `rawTo`, and guard it in `emailForOrder` if it doesn't.
- `actions/counter/action.ts`:
  - `placeCounterOrder(businessId, input: { tableId: string | null; walkInName: string | null; billId: string | null; pay: "CASH" | "CARD" | null; code: string | null; items: { menuId; quantity; options?; note? }[] }): Promise<{ ok: true; orderNumber: string } | { ok: false; message: string }>`;
  - `requireOwner(businessId)`, then `createOrder` with `customerName: walkInName || "Walk-in"`, empty email and phone, and `origin: ""`;
  - an `OrderInputError` maps to `{ok:false,message}`;
  - `counterData(businessId)` returns `{ menu (categories → dishes with options and prices), tables (active, only if can(business,"tableOrdering")), openBills, dineInPayment }`;
  - `settle(billId, method)` uses `isOwner` on the bill's business, then `settleBill`;
  - `tableBill(tableId)` uses `isOwner`, then `openBillForTable`.

- [ ] **Step 1: Implement.** Use `quoteOrder` for the live total in the UI (Task 4); the server reprices anyway.
- [ ] **Step 2: Add a source-scan test** `lib/bills/counter-route.test.mts`, asserting that `app/api/orders/route.ts` doesn't contain `staff`.
- [ ] **Step 3: Run tsc, lint and the full tests.** Expected: clean.

### Task 4: The Counter screen

**Files:**
- Create: `app/(dashboard)/[restaurantId]/(routes)/counter/page.tsx`, `components/dashboard/counter/CounterView.tsx`
- Modify: `components/dashboard/NavigationSidebar.tsx` (a Counter item under Operations, after Orders, icon `Store`), and the Orders page header (a "New order" link to `counter`).

**Interfaces:**
- Consumes: Task 3's actions.

- [ ] **Step 1: Build `CounterView`:**
  - a category strip and dish tiles; a dish with option groups opens a dialog using `lib/menu/options` (rebuild the picker in dashboard styles, or reuse `DishOptionsDialog` if it themes cleanly);
  - a ticket with quantity steppers, notes, a code field and the live total from `/api/deals/quote`;
  - "Who's it for": Table (a select, Pro only) or Walk-in (a name, or one of the open walk-in bills);
  - with AT_END, a "Send to kitchen" button and the line "Adds to <label>'s bill";
  - with ON_ORDER, "Cash · $X" and "Card · $X" buttons;
  - on success, a toast "Sent to kitchen · #<code>", and the ticket clears;
  - with AT_END, an "Open bills" list with each label, its total and "Settle", which opens Task 5's bill panel.
- [ ] **Step 2: Check it on the scratch copy** with a Zz restaurant, using the recipe in Task 6. Expected: an order appears on the kitchen board as Accepted, and in Orders with an Unpaid chip.

### Task 5: Bills in the floor plan, and settling

**Files:**
- Create: `components/dashboard/bills/BillPanel.tsx`
- Modify: `components/dashboard/floor/TableSheet.tsx`, `components/dashboard/order/OrderTable.tsx` (receipt row "Bill: <label>"; select `bill` in `getOrdersByBusiness`), and `actions/floor/action.ts` (`guestsLeft` returns `{ unpaid: true }` instead of closing when the table has an open bill with a total above 0 and `force` isn't set).

**Interfaces:**
- `BillPanel({ bill: BillView, onSettled })`: lists the rounds and their dishes, shows the total, and has Settle bill · Cash / Card buttons with Busy. Once paid, it shows "Paid · cash, 7:42 pm".
- `guestsLeft(tableId: string, force?: boolean): Promise<{ unpaid: true } | void>`.

- [ ] **Step 1:** TableSheet loads `tableBill(table.id)` when it opens and shows a "Bill" section with `BillPanel`. "Guests left" calls `guestsLeft(id)`. On `{unpaid:true}` it shows an inline warning, "This table hasn't paid yet.", with buttons "Settle bill" (scrolls to the panel) and "Leave anyway" (calls `guestsLeft(id, true)`).
- [ ] **Step 2: Run tsc, lint and the full tests.** Then check on the scratch copy: two rounds on T9 make one bill whose total is the sum; settling with Cash marks both rounds Paid · cash; Guests left then closes without a warning.

### Task 6: The setting, storefront copy and end-to-end check

**Files:**
- Create: `components/dashboard/settings/DineInPaymentSetting.tsx`, `actions/bills/action.ts` (`setDineInPayment(businessId, value)` with `requireOwner`)
- Modify: `app/(dashboard)/[restaurantId]/(routes)/settings/page.tsx` (render the setting under the info form), `app/restaurant/[slug]/order/page.tsx` (with a preset table, the description becomes the AT_END or ON_ORDER copy from Global Constraints)

- [ ] **Step 1:** The setting is a two-option radio group (rounded-2xl cards), "Pay at the end" or "Pay when ordering", each with a one-line hint. It saves on change and shows a toast.
- [ ] **Step 2: End-to-end check on a scratch copy.**
  1. Rsync the repo to `$D/rc` and symlink node_modules.
  2. Add the owner bypass (`ZZ_OWNER`) and the public-routes patch.
  3. Run `npx next dev -p 3124` and create a Zz PRO restaurant with table T9 and one dish.
  4. Check:
     - the QR order on T9 and a counter round on T9 land on one bill;
     - two rapid counter rounds on a fresh table land on one bill (fire two `placeCounterOrder` calls at once through the page);
     - a cancelled round drops out of the total;
     - settling with cash marks both rounds paid, and settling again does nothing;
     - a round after settling opens a new bill;
     - with ON_ORDER, the counter requires cash or card;
     - on a Free plan, the counter hides tables and a walk-in bill works.
  5. Delete the Zz data and stop only the processes you started.
- [ ] **Step 3: Run tsc, lint and the full tests.** Expected: clean.
