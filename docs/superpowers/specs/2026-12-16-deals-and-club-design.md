# Deals & the guest club: design

## Why
Restaurants on Restura should be able to bring guests back and get them to order more, from their own website instead of a delivery app. They do it with three things:
- **Deals:** discounts, either automatic or with a code.
- **A club of their own:** members get member-only deals and rewards.
- **Loyalty stamps:** a reward for every Nth order.

The club belongs to each restaurant: "your customers, not ours".

## Goals
- Owners create deals in a minute: % off, an amount off, or free delivery, with simple rules.
- Guests see deals on the website and in the basket, and can type a code at checkout.
- Guests join a restaurant's club with only their email and a 6-digit code. Their past orders count straight away.
- An optional loyalty card: every Nth delivered order earns a reward.
- Personal one-time codes: a welcome reward, a birthday treat, a "come back" code in the "How was it?" email, and loyalty rewards.
- All discounts are worked out and checked on the server. The browser's numbers are never trusted.
- Owners can see what each deal brought in.

## Non-goals (this version)
- Set menus and combos at a fixed price ("any main + drink for $15").
- Points per dollar, member tiers, and Apple or Google Wallet cards.
- Codes sent by text message.
- Bulk marketing emails to members. We only record whether each member agreed to receive them.
- One Restura account that works across restaurants.
- Deals on table bookings.

## Anti-goals (a failure even if it works)
- A guest gets a bigger discount than the rules allow: by stacking codes, changing prices in the browser, using a one-time code twice at the same moment, or cancelling and re-ordering.
- The total goes below zero, or a discount applies to the delivery fee by mistake.
- The club feels like a hurdle. Ordering as a guest without joining must stay exactly as quick as today.
- A member's email is shared across restaurants, or used to email them deals they didn't agree to.

## Constraints
- It runs on the existing stack: Next.js 14 App Router, Prisma on Neon Postgres (the database production also uses), Clerk only for owners, and Resend for email.
- Guests never use Clerk. Clerk charges per active user, and keeping guests apart from owners keeps security simple.
- Deals and the club are **Pro** features. They're added to `lib/plans/features.ts` as `deals` and `club`, and the server enforces them like the other Pro features, including the 7-day grace period.
  - **On Free:** codes and automatic deals stop applying and the club pages are hidden. Members and deals are kept.
- Cost: one email per sign-in code and per reward. No new paid services.
- The house rules apply: `@restura/` imports, rounded-full controls and rounded-2xl boxes, serif headings on the website, and the loading rules (whole-page loader, skeletons for lists, a busy state on buttons).

## Approaches considered
- **Guest sign-in by a 6-digit email code (chosen):** there's no password, it works across devices, and email scanners can't use it up by clicking.
- **Sign-in by an email link (rejected):** scanners open links automatically (the unsubscribe flow hit this), and a link is awkward when the email is on another device.
- **Clerk for guests (rejected):** it costs money per active user, and guests and owners would share one login system.
- **One shared account across restaurants (rejected by the owner):** it pulls Restura toward being a marketplace.

## Design

### 1. Deals
**A deal has these settings:**
- **Name:** shown to guests, e.g. "15% off lunch".
- **Discount kind:**
  - `PERCENT`: value 1–100, applied to the food subtotal only;
  - `AMOUNT`: a fixed amount off, never more than the subtotal;
  - `FREE_DELIVERY`: the delivery fee becomes 0, and only delivery orders qualify;
  - `BUY_X_GET_Y`: buy X items, get Y items at a percent off, where 100% means free (§1a).
- **What it covers:** for `PERCENT` and `AMOUNT`, either the **whole order** or **selected dishes**. Selected dishes means particular dishes, whole categories, or both.
  - **% off selected dishes:** that percent off the matching items only.
  - **Amount off selected dishes:** that amount off **each** matching item, never more than the item's price.
- **How guests get it:** automatic, which means no code, or a **code**.
  - A code is 3–20 letters and numbers, stored in capitals, unique within the restaurant, and typed in any case.
- **Members only:** on or off.
- **Rules:** all optional.
  - **Minimum subtotal.**
  - **Order types:** pickup, delivery or dine-in. None picked means all.
  - **Start and end:** date and time.
  - **Days of the week and a time window,** e.g. weekdays 12:00–15:00, in the restaurant's time zone (`Business.timeZone`, falling back to UTC).
  - **Total uses**, e.g. the first 100 orders.
  - **Uses per guest.** The default for codes is 1. A guest is identified by email, or by phone digits when the email is empty.
- **Active:** a switch to pause the deal.

### 1a. Buy X, get Y
- **Settings:**
  - **Buy:** X items from the "buy" dishes or categories.
  - **Get:** Y items from the "get" dishes or categories, at a percent off (100 = free). Empty means the same dishes as "buy".
  - **Most times per order:** optional. Empty means it repeats: buy 4, get 2.
- **An item's price includes its options** (e.g. large, extra cheese), because that's what the guest pays.
- **Which items get the discount (the cheapest, so the deal can't be abused):**
  - **Same dishes for buy and get:** spread every matching item out one by one, sort from most to least expensive, and go through them in groups of X+Y. The Y cheapest in each full group get the discount. Example, "buy 2 get 1 free" with $12, $10 and $8 momos: the $8 one is free.
  - **Different dishes:** the number of discounted items is (buy items ÷ X, rounded down) × Y, capped by the most-times setting. It goes to the cheapest "get" items. An item in both lists counts as a "buy" item first.
- **The guest must add the "get" item to the basket themselves.** Nothing is added automatically. The basket nudges: "Add 1 more momo to get 1 free".

### 1b. Showing deals on dishes
- **A badge on the dish:** a dish covered by a deal that's live now (automatic, or members-only for signed-in members) shows a small badge with the short deal text on the menu and order pages, e.g. "Buy 2 get 1 free", "20% off" or "$2 off".
- **Codes aren't advertised:** coded deals show no badge, because the code is the secret.
- **One discount line:** the order stores and shows a single discount line, "Discount (Buy 2 get 1 free) −$8.00". It isn't split across the items.

**One discount per order.** The server works out each candidate's value and applies the one worth the most:
- every automatic deal the order qualifies for;
- the code or reward the guest entered.

If the code the guest entered is worth less than an automatic deal, checkout says so: "A better deal was applied: 15% off lunch". Codes never stack.

**When a code doesn't work,** the guest sees one plain reason:
- "This code has ended"
- "Spend $12 more to use this code"
- "This code is for delivery orders"
- "Members only: join the club to use it"
- "You've already used this code"
- "This code isn't valid"

**Showing the discount before ordering:**
- A public quote endpoint, `POST /api/deals/quote`, takes the basket, the order type, the code and the member's cookie. It answers with the discount, its label and the reason when a code doesn't work.
- It uses the same pricing and rules as order creation, but saves nothing and claims nothing.
- When the order is placed, everything is worked out again. The quote is never trusted.

**Guessing codes:**
- Personal codes are 8 random characters, about 40 bits, so guessing one isn't practical. Shared codes are meant to be passed around anyway.
- So there's no extra limit on guesses. A code that doesn't exist and one from another restaurant get the same "This code isn't valid" reply.

**Rounding:** discounts are rounded to the cent, and `total = subtotal − discount + deliveryCharge` never goes below 0.

**Use counts:**
- **Total-use limits** are claimed inside the order transaction with a guarded update ("add one use only if uses < limit"). Two guests can't take the last use at the same moment. If the claim fails, the order goes through without the deal, and the guest is told before placing it whenever possible.
- **Per-guest limits** count that guest's earlier non-cancelled orders that used the deal.
- **A cancelled order gives its use back,** both to the deal's count and to a personal code.

### 2. Personal one-time codes
These are codes tied to one guest's email. They cover the welcome reward, the birthday treat, the come-back code and loyalty rewards.
- **Format:** a random, readable 8-character code, e.g. `JOEY-7KQ2`.
- **What each one holds:**
  - the restaurant, the guest's email and a reason (`WELCOME`, `BIRTHDAY`, `COME_BACK` or `LOYALTY`);
  - the discount (kind and value) and an optional minimum spend;
  - an expiry date;
  - when it was used, and on which order.
- **Rules:**
  - Only an order with the same email can use it.
  - It works once. The claim is a guarded "mark used only if still unused" update.
  - **Come-back codes don't need club membership.** They go to anyone who received a "How was it?" email.
- **Owner settings** on the Deals page, "Personal rewards" card:
  - **Welcome reward:** on or off, and its value. Default off.
  - **Birthday treat:** on or off, and its value. Default off.
  - **Come-back code in "How was it?" emails:** on or off, its value, and how many days it's valid. Default off, 30 days.
- **Not repeated:** a guest gets at most one code per reason per period. Codes are recorded with a unique key such as `come-back:<orderId>`, `birthday:<memberId>:<year>`, `welcome:<memberId>` or `loyalty:<memberId>:<milestone>`.

### 3. The club
**Joining and signing in:**
1. The guest enters their email.
2. We email a 6-digit code. It's valid for 10 minutes.
3. They type the code, and they're signed in.

**Limits:**
- **Sending codes:** at most 3 per email per restaurant every 15 minutes.
- **Wrong guesses:** at most 5 per code.
- We store a hash of the code, never the code itself.

**Signed in:**
- The guest stays signed in for 60 days, on that restaurant's website only.
- It's held in a signed cookie, signed with a new secret, `GUEST_SESSION_SECRET`.
- Signing out clears it.
- Deleting a member ends their sign-in, because the member can no longer be found.

**What a member record holds:**
- the restaurant and the email (stored lowercase, unique per restaurant);
- an optional name;
- an optional birthday (month and day only);
- whether they want deals by email (off by default);
- when they joined.

**Where guests meet it on the website:**
- A small "Join the club" link in the header. When signed in, it becomes the member's name.
- A card at checkout: "Join Joey's Club: member deals and rewards". It's optional and never blocks ordering.
- **"My club" page** at `/restaurant/<id>/club`:
  - loyalty stamps so far, as a card with N spaces;
  - rewards ready to use, each with a "Use now" button that adds it to the basket;
  - past orders, with "Order again";
  - settings: name, birthday, deals by email, sign out, and "Leave the club".
- **Leave the club** deletes the member, their sign-in codes and their unused personal codes. Their orders stay, because the restaurant needs them.

**Checkout when signed in:**
- Name and email are filled in.
- Usable rewards and member deals appear as choices.
- The best one is picked by default.

**The website stays fast.** The "Join" header link reads the cookie on the server. There's no extra request on every page.

### 4. Loyalty stamps
**Settings → Club** (Pro):
- **Switch:** on or off. Default off.
- **Orders needed:** N, from 3 to 20. Default 8.
- **Reward:** an amount off, % off or free delivery, with its value.

**A stamp** is a delivered order (status `DELIVERED`) whose email matches the member. It counts orders from before they joined. Cancelled orders don't count.

**When an order becomes delivered,** whether set by hand or by the automatic rules:
- If the guest is a member and loyalty is on, count their delivered orders.
- When the count reaches a multiple of N, create a `LOYALTY` personal code. It's not repeated, thanks to its unique key.
- Email it: "Your reward at Joey's is ready".

**Stamps aren't stored as a number.** They're counted from orders (`delivered count mod N`), so they can't drift out of step.

### 5. Emails
These are new kinds in the existing email system. Each is logged in `EmailLog`, protected from double-sends by the same key scheme, and respects opt-outs.
- `club-code`: the sign-in code. It's always sent, and owners can't switch it off.
- `reward-ready`: a loyalty reward, a welcome reward or a birthday treat. It's Pro, and owners can switch it off.
- **The come-back code** is a block inside the existing "How was it?" email, not a separate email.
- **Birthday treats** are created by the existing daily cron at 07:00 UTC, in the restaurant's time zone. They're sent only to members who said yes to deals by email.

### 6. Owner screens
- **Sidebar:** a new **Growth** group holds **Deals** and **Club**. Both show the Pro chip on Free.
- **Deals page:**
  - a list of deals with their status (Live, Scheduled, Ended, Paused), uses and the sales they brought in;
  - create and edit in a form with a live preview of how guests will see the deal;
  - the "Personal rewards" card.
- **Club page:**
  - member count, new this month, and rewards earned and used;
  - a searchable list of members;
  - the loyalty settings.
- **The Customers page:** members get a "Member" tag.

**Where the discount shows:** order details, the receipt pop-up, the guest's order-tracking page and the "order confirmed" email get a "Discount (CODE or deal name) −$X" line. The kitchen board doesn't show money, so it doesn't change.

**Analytics:** revenue keeps using the order total, which is already after the discount. A "Discounts given" figure is added to the Deals page, not to Analytics.

### 7. Data changes
These are added to the database with Prisma's push command, with the owner's OK as usual.
- **`Order`** gains:
  - `discount Float @default(0)`;
  - `dealId String?`;
  - `rewardCodeId String?`;
  - `discountLabel String?` (what to show, e.g. "WELCOME10").
- **`Deal`:** the fields in §1, plus `uses Int @default(0)`.
  - Dish and category lists are plain id lists (`menuIds`, `categoryIds`, `getMenuIds`, `getCategoryIds`). A deleted dish just stops matching.
  - Buy-X-get-Y adds `buyQty`, `getQty`, `getPercent` and `maxPerOrder`.
- **`RewardCode`:** the fields in §2, with a unique `key`.
- **`Member`:** the fields in §3, plus a unique pair (business, email).
- **`MemberLoginCode`:** email, business, code hash, expiry, attempts and when it was created.
- **`Business`** gains:
  - the loyalty settings (`loyaltyOn`, `loyaltyEvery`, `loyaltyRewardKind`, `loyaltyRewardValue`);
  - the personal-reward settings (welcome, birthday, come-back: on or off, value, and days valid for come-back).

**The delivery fee** (10 today) moves into one shared constant that both checkout and the server read. Making it a setting isn't part of this work.

### 8. Pure logic, with tests
- `lib/deals/rules.ts`:
  - `isEligible(deal, order, now, tz)` gives back an allowed result or a reason;
  - `buyXGetY(deal, units)`: the discounted items;
  - `nudgeFor(deal, order)`: "Add $6 more…" and "Add 1 more…";
  - `discountFor(deal, order)`;
  - `bestDiscount(candidates)`;
  - code normalising.
- `lib/club/stamps.ts`: `stampsFor(deliveredCount, every)` and `newMilestone(prevCount, count, every)`.
- `lib/club/session.ts`: sign and verify the member cookie; hash and check sign-in codes.

All of these get `node --test` tests, like the existing pure modules.

## Left to the builder
- Exact screen layouts, within the house styling rules.
- Code formats and random sources: crypto-random, with no ambiguous characters like O/0 or I/1.
- The order of migrations and services, as long as each part works on its own.

## Build order
1. **Part 1, deals:**
   - the data, the rules and checkout, in the order service;
   - the Deals page;
   - the banner, basket nudge and code field on the website;
   - the discount line everywhere it shows;
   - the come-back code in "How was it?" emails.
2. **Part 2, the club:**
   - sign-in by code;
   - the "My club" page;
   - members-only deals, the welcome and birthday rewards, loyalty stamps;
   - the Club page;
   - the Member tag on Customers.

## My calls (please check)
- **Percent discounts apply to food only**, never to the delivery fee.
- **Buy-X-get-Y discounts the cheapest items,** and an item's price includes its options.
- **Coded deals get no badge on dishes.** Only automatic deals are advertised.
- **The best discount wins automatically,** even over a code the guest typed, and checkout explains why.
- **A cancelled order gives its use back** (deal count and personal code).
- **Orders from before joining count toward stamps.**
- **Birthday emails go only to members who said yes to deals by email.**
- **Come-back codes go to any guest,** not only members.
- **"Leave the club" keeps the guest's orders** but deletes the member, their sign-in codes and their unused codes.
- **New env setting:** `GUEST_SESSION_SECRET`.
