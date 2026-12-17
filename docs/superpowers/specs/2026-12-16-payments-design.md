# Online payments: design

Date: 16 Dec 2026. Status: draft, waiting for the owner's approval.

## Why

Web orders are placed unpaid today. Pickup and delivery guests can order and never turn up, and
the restaurant has already cooked. Paying upfront ends that, and "orders arrive already paid" is a
selling point for Restura. Restura earns from the Pro plan only and takes nothing from orders,
which also answers competitors who sell "0% of your sales".

## Decisions made with the owner

- **Each restaurant connects its own Stripe account (Stripe Connect).** The money goes straight to
  the restaurant. Refunds, disputes, payouts and Stripe's fees are the restaurant's, as with any
  shop. Restura never holds guest money and adds no fee per order.
- **Pickup and delivery from the website are always paid online.** A restaurant without a
  connected Stripe account can't take pickup or delivery orders.
- **The website's order page offers only Pickup and Delivery.** Dine-in is not a choice there.
- **QR table orders (the Pro "Table ordering" feature) let the guest choose** "Pay now" (online,
  same as pickup) or "Pay at the counter".
- **Payment happens on Stripe's own payment page** (Stripe Checkout, hosted). The guest taps
  "Pay $X", pays on a Stripe page showing the restaurant's name and logo, and comes back to the
  order tracking page.
- **Payment methods are whatever the restaurant turns on in its Stripe dashboard**: cards,
  Apple Pay, Google Pay, Link, Afterpay, Zip and so on. Restura keeps no list.

## Goals

- No pickup or delivery order reaches the kitchen before it is paid.
- A guest pays with whatever the restaurant offers, including Apple Pay and buy now, pay later.
- An owner connects Stripe in a few minutes from the dashboard and sees clearly whether it is
  working.
- Cancelling a paid order refunds it with no extra step.
- Staff can see at a glance whether an order is paid, and mark counter payments.

## Non-goals (this round)

- A payment form inside Restura's own page (embedded checkout). Possible later; the rest of this
  design doesn't change if it comes.
- Pro billing through Stripe (subscriptions). Pro stays switched on by hand for now.
- Tips, split bills, partial refunds, Tap to Pay on a phone, card machines.
- Payments for bookings (deposits) or gift cards.

## Anti-goals

- An order the guest paid for that the kitchen never sees. Payment confirmation must never be
  lost; every path that marks an order paid must also release it to the kitchen.
- Charging a guest twice for one order, or refunding twice.
- Restura holding or moving guest money.
- Hiding the pay-at-counter choice from table guests, or making it look second-rate.

## How it works

### Owner: connecting Stripe

- A new **Payments** section under Settings. It shows one of three states:
  - **Not connected:** "Connect Stripe to take online orders", with a Connect button.
  - **Connected, setup unfinished:** Stripe still needs details (bank account, ID). A button goes
    back to Stripe to finish.
  - **Ready:** the Stripe account's name, a link to the Stripe dashboard (for payouts, refunds,
    payment methods), and a Disconnect option.
- Connecting uses Stripe Connect onboarding (Stripe-hosted). The connected account owns its
  Stripe dashboard, pays Stripe's fees and is liable for disputes (Standard-style account).
- "Ready" means Stripe reports the account can take charges. Restura keeps that flag up to date
  from Stripe's account update events, so the button and the storefront change by themselves.
- Until the account is ready, the dashboard home shows a card: "Connect Stripe to take orders".
  The storefront hides "Order online" and the order page says ordering is not open yet; menu,
  bookings and everything else are unchanged.
- Payments are available on Free and Pro. Online ordering already works on Free, and it now
  needs payment.

### Guest: pickup and delivery

1. Guest fills the cart and checkout as today, then taps **Pay $X**.
2. Restura creates the order the same way it does now (prices, deal and table worked out on the
   server, discount claimed), but in a new **Awaiting payment** state, and opens a Stripe Checkout
   page on the restaurant's account for exactly the order's total, with the order's lines shown.
3. The guest pays on Stripe and returns to the order tracking page.
4. When Stripe confirms the payment, the order becomes **Pending** and paid. Only then do the
   kitchen alert, the live feed, the "order received" email and everything else that follows a
   new order happen, exactly as they do today.
5. If the guest leaves or the payment fails, the checkout page expires after 30 minutes. The
   order is then dropped quietly: its discount or reward code is released, no email is sent, and
   it never shows anywhere in the dashboard.

The tracking page needs to handle the guest arriving back before Stripe's confirmation reaches
Restura ("Confirming your payment…"), and an order that expired ("Payment didn't go through").

### Guest: QR table orders

- The order page opened from a table QR code shows two buttons: **Pay now** (the flow above) and
  **Pay at the counter**.
- "Pay at the counter" places the order straight away, unpaid, as table orders work today.
- If the restaurant has no Stripe account connected, only "Pay at the counter" shows.

### Staff

- Every order shows its payment: **Paid online**, **Paid · cash**, **Paid · card**, or **Unpaid**
  (only table orders can be unpaid). This shows on the orders list, the order sheet, the kitchen
  board, and receipts.
- An unpaid order has **Mark paid → Cash / Card**.
- **Cancelling a paid-online order refunds it in full** through Stripe. This includes orders the
  automatic rules cancel for being left Pending too long. The guest's cancellation email says the
  refund is on its way.
- A refund made from the Stripe dashboard shows on the order as **Refunded**; it does not change
  the order's status.
- Orders still awaiting payment are never shown or counted: not in orders, the kitchen,
  analytics, customers, notifications or search.

## Rules that matter

- **Stripe's confirmation is the only thing that marks an order paid.** The guest returning to
  the tracking page is not proof; the server checks with Stripe (the event Stripe sends, and a
  check of the checkout session when the guest lands, whichever comes first).
- **Marking paid happens once.** Both paths may arrive; only the first changes anything, and only
  it sends the alerts and emails.
- **The amount charged is the order's total in the database**, never a figure from the browser.
- **Refunds happen once,** even if Cancel is pressed twice or two dashboards act at once.
- **An expired checkout releases the order's discount,** the same way auto-cancel does today.
- **Events from Stripe are verified** with the webhook signing secret, and matched to the right
  restaurant and order. Anything that doesn't match is ignored.
- Currency is Australian dollars, as the storefront shows today.

## Data (outline)

- Business: the connected Stripe account's id, and whether it can take charges.
- Order: a new status for awaiting payment (or an equivalent that every existing query excludes),
  plus payment state (unpaid, paid, refunded), how it was paid (online, cash, card), when it was
  paid, and the Stripe checkout session and payment ids.

## Setup the owner does

- Create a Stripe platform (Connect) account for Restura in Stripe, in test mode first.
- Add to the environment: the Stripe secret key, the Connect webhook signing secret, and the
  publishable key if needed. The owner adds these; they are never committed or printed.
- Point a Connect webhook in Stripe at Restura's webhook address. For local testing, the Stripe
  command-line tool forwards events.

## Left to the builder

- Exact Stripe API calls, the account type flags, and onboarding link handling.
- The schema details and names, within the outline above.
- How to show the payment state on each screen, following the existing look.
- How "awaiting payment" orders are excluded from existing queries.
- Copy on the new screens and emails, following the existing tone.

## Approaches considered

- **Stripe's hosted payment page (chosen).** Apple Pay works with no setup per restaurant, Stripe
  handles card security and new methods, and it is the least code. Guests leave the site for a
  few seconds.
- **A payment form inside the checkout panel.** Seamless, but needs each restaurant's domain
  registered with Apple Pay and much more to build and test. Can come later without changing the
  rest.
- **Stripe's page embedded in the site.** A middle ground with the same Apple setup as the form.

Money flow considered: restaurants' own Stripe accounts (chosen); Restura collecting and paying
out (rejected: Restura would hold guest money and own refunds and disputes); counter-only marking
(kept as part of the design, for table orders).

## Calls I made (check these)

- Ordering turns off for a restaurant until Stripe is connected and ready, including Joey's
  kitchen.
- Payments are on both Free and Pro.
- The checkout page expires after 30 minutes.
- A refund made in Stripe shows as "Refunded" without cancelling the order.
- Abandoned orders are dropped from view rather than shown as cancelled.
- An order whose total is $0 (a reward covers it all) skips payment and is placed straight away;
  Stripe can't charge less than 50 cents.
- On Free, a table QR link opens the normal order page (Pickup and Delivery, paid online), since
  Table ordering is Pro.
- If a refund fails (for example the restaurant disconnected Stripe), the order is still
  cancelled, shows "Refund failed: refund it in Stripe", and the owner gets a notification.
- Loyalty stamps, come-back codes and reviews work as today: they follow Delivered orders, and an
  order only reaches Delivered after it was paid or placed at a table.
