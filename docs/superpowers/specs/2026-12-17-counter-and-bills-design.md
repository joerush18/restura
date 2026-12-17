# Counter mode and table bills: design

## Why
Restaurants take many orders in person: walk-ins, tables, phone calls and people at the counter. Restura
only takes orders from guests' phones. Counter mode lets staff ring up an order in seconds. Table bills
match how dine-in works: in many places guests order several rounds and pay once before they leave. In
others they pay as they order, so each restaurant chooses.

## Goals
- Staff place an order from the dashboard in a few taps, with the same menu, options, prices and deals the website uses.
- The setting **Dine-in payment** offers "Pay at the end" (the default) or "Pay when ordering".
- With "Pay at the end", each table or walk-in party has **one open bill**. Every round (from staff or the table's QR code) adds to it, and staff settle it once with Cash or Card.
- Orders that staff place go straight to the kitchen as accepted.

## Non-goals
- Card readers, Tap to Pay, and online payment of a bill. Online payments are switched off for now.
- Splitting a bill, tips, and partial payments.
- **Pickup and delivery from the counter.** Pickup and delivery are website orders, always paid online (the owner's rule). Counter mode is only for guests who are there in person: tables and walk-ins.
- Staff accounts: owners only, like the rest of the dashboard.

## Anti-goals
- A table's bill must never show another party's orders.
- Settling must never mark an order paid twice, or miss a round.
- The kitchen's view doesn't change: each round is its own ticket.

## Approaches
- **A. A Bill table (chosen by the owner).** Bill holds the restaurant, an optional table, an optional name, open or paid, the payment method and when it was paid. Orders link to it with an optional `billId`. Totals and settling are exact, and walk-ins without a table work.
- **B. No new table.** A table's bill would be all its unpaid dine-in orders. It's less work, but walk-ins without a table don't fit and old unpaid orders leak into the next party's bill. Rejected.

## The setting
- **Where:** Settings → Restaurant details → **Dine-in payment**.
- **Field:** `Business.dineInPayment` with values `AT_END | ON_ORDER`, default `AT_END`.
- **Pay at the end:**
  - table and walk-in orders join the open bill;
  - QR guests see "Order more anytime, and pay before you leave";
  - the order isn't paid until the bill is settled.
- **Pay when ordering:**
  - no bills;
  - counter-mode table orders must choose Cash or Card when placed;
  - QR guests see "Please pay at the counter";
  - their order comes in Unpaid, and staff mark it paid with the existing Cash/Card buttons.
  - Once online payments are switched on, QR guests get the existing pay now / pay at counter choice. Bills ignore online payment for now.

## Bills
- **Opening:** the first dine-in round for a table, or for a walk-in name, opens a bill. Later rounds for the same table join it while it's open.
  - To keep one open bill per table, a transaction looks for the open bill and creates one only if none exists. A partial unique index on (tableId) where status is OPEN backs this up.
- **Total:** the sum of its rounds' totals, leaving out cancelled rounds. Discounts stay per round.
- **Settle bill → Cash / Card:**
  - in one transaction, every non-cancelled round becomes PAID with that method and the same `paidAt`, and the bill becomes PAID;
  - the update only touches an OPEN bill, so a second tap does nothing;
  - rounds still cooking can be settled.
- **Closed bills:** once a bill is paid, the next round opens a new bill.
- **Guests left:** on a table with an open bill that has unpaid rounds, staff are asked "This table hasn't paid yet", with the choice to "Settle bill" or "Leave anyway". Leaving anyway leaves the bill open and unpaid, and it shows in a list of open bills.
- **Where bills show:**
  - the floor plan's table panel shows the bill's rounds, dishes, total and the Settle buttons;
  - the counter screen lists open bills;
  - the order details show "On bill: T4".
- **Walk-ins without a table:** the bill is named, for example "Walk-in · Sam", and staff choose it in counter mode to add rounds.

## Counter mode
- **Where:** a sidebar item **Counter** under Operations, and a "New order" button on Orders. Route: `/[restaurantId]/counter`.
- **Screen:** menu tiles grouped by category, an option picker for dishes with options, a ticket with quantities and the total, and an optional deal code.
- **Order types:**
  - **Table:** choose a table from the floor plan;
  - **Walk-in:** a name, or pick an existing open walk-in bill.
  - Both are DINE_IN. There's no Pickup: pickup and delivery are website orders, paid online only.
- **Payment when placing:**
  - "Pay at the end": none, the round joins the bill;
  - "Pay when ordering": Cash or Card.
- **The order itself:**
  - it uses the same server-side pricing, options and deals as `createOrder`;
  - the status is CONFIRMED (accepted), so the 10-minute auto-cancel never applies;
  - the email is optional, so no guest email is sent without one;
  - it shows in Orders, the live feed, the kitchen and analytics like any other order.
- **Owner-only:** a new server action checks `requireOwner`, and the public order API is unchanged.
- **Dine-in rules:** the public rule stays: "Dine-in orders are placed from the QR code on your table." Counter mode may place a dine-in order without a table, for a walk-in bill.

## Builder's calls
- Layout details, and how the bill shows inside the table panel.
- Placeholder customer details for staff orders, such as name "Walk-in" with empty email and phone; the columns are required strings.
- Whether Free plans get counter mode. Proposed: yes, since it's core POS.

## Change (owner, 2026-12-17): walk-ins are seated at a table
Walk-ins are the same as table guests: on arrival they are allocated a table, and every order and the bill belong to that table. There are no table-less walk-in bills. The Counter requires a table; sending a round for a table that isn't seated seats it on the floor plan. On Free (no tables) the Counter explains that it works with tables on Pro.
