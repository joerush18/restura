# Free and Pro plans — product plan

## Why
Restaurants should be able to start on Restura for free and pay once it is clearly earning them money.

- **Free** has to be good enough to run a restaurant day to day: website, online orders, bookings and kitchen. That's what gets restaurants to sign up and stay.
- **Pro** sells growth and time saved: more repeat guests, fewer no-shows, bigger orders and less admin. No other platform does these together for a small restaurant.

## Goals
- Two plans, Free and Pro, plus a 14-day Pro trial for every new restaurant.
- One list in the code that says which plan each feature needs. The sidebar, the locked pages and the server checks all read it.
- Locked features explain themselves, with what they do and an Upgrade button, instead of being greyed out.
- The server enforces the plan, not just the dashboard.
- A clear order for building the new Pro features.

## Non-goals (for now)
- More than two plans (for example a "Business" plan for groups of restaurants). Revisit once multi-location exists.
- Charging guests fees. Restura charges restaurants, never their guests.
- Usage caps on Free, such as a monthly order limit. A cap that stops orders on a busy Friday would lose the restaurant's trust for good.

## Anti-goals (failure even if it "works")
- A restaurant's guests notice anything when the restaurant's Pro ends. Their links, orders and bookings must keep working.
- Data is deleted or hidden for good on downgrade. It's always kept and comes back on upgrade.
- Pro features that are only blocked by hiding a button.

## How a restaurant becomes Pro (calls made)
The owner didn't choose between card payments now and switching restaurants on by hand, so these are my calls:
1. **Phase 1, now:**
   - Every new restaurant gets a 14-day Pro trial automatically.
   - After that, a restaurant goes Pro when you switch it on by hand, for restaurants that pay you directly.
   - The Upgrade button opens a "Talk to us" form that emails you.
   - No payment code is needed yet.
2. **Phase 2:**
   - Stripe subscriptions: Stripe's own checkout page, its customer portal for changing cards or cancelling, and a webhook that keeps the plan in sync.
   - Built on Phase 1 without redoing it: Stripe only changes the same `plan` and `planUntil` fields.

**Suggested price:** start at about $39 a month for Pro, with yearly billing at two months free. It's not fixed in the code; it's a setting.

## What's on each plan

### Free: run the restaurant
| Area | Included |
|---|---|
| **Website** | Restaurant page with menu, gallery strip, story and hours. Uses the default theme, with a small "Powered by Restura" line. |
| **Ordering** | Online orders (pickup, delivery, dine-in from the website), dish options, sold-out switch, server-side pricing, order tracker |
| **Bookings** | Booking requests, confirm or decline, booking card, automatic no-show marking |
| **Kitchen** | Kitchen board, automatic order rules, pausing online orders, printable receipts |
| **Dashboard** | Today's numbers on the home page, notifications with sound, ⌘K search |
| **Menu** | Dishes, categories and photos |
| **Reviews** | Collecting and reading reviews |
| **Settings** | Restaurant details, opening hours, alerts and sounds |
| **Emails** | Order received, ready and cancelled; booking received, confirmed and cancelled; new booking request to the owner |
| **People** | One login: the owner |

### Pro: grow the restaurant
Already built, and moving behind Pro:
| Feature | Why it's Pro |
|---|---|
| **Analytics** (charts, comparisons, CSV export) | Insight into the business |
| **Customers list** (regulars, spend, last visit) | The base for winning repeat guests |
| **Floor plan, timeline and table QR ordering** | Runs a busy dining room |
| **Booking reminder and "How was it?" emails** | Fewer no-shows, more reviews. Also the emails that cost the most to send. |
| **All website themes and dashboard colours, without "Powered by Restura"** | Their own brand |

New, built after the plans are in place. Each one gets its own plan when its turn comes:
| # | Feature | What it does | Why it stands out |
|---|---|---|---|
| 1 | **Deals & discount codes** | Percentage or amount off, with expiry, minimum spend and usage limits. Applied at checkout by the server. An automatic "come back" code in the "How was it?" email. | Turns emails into repeat orders |
| 2 | **Win back unhappy guests** | A 1–2★ review or a cancelled order flags the guest. One button sends an apology with a one-time credit code. | Turns a bad review into a return visit |
| 3 | **"Your usual?"** | A returning guest, recognised by email or phone, gets a one-tap reorder of their last order. | Faster reorders, bigger lifetime value |
| 4 | **Table tab & split bill** | Everyone at a table orders from their own phone onto one shared tab, then splits it by person or by item. | Rare on small-restaurant platforms; guests feel it straight away |
| 5 | **Live "how busy" + waitlist** | The website shows "Quiet now" or "About 25 min". When the restaurant is full, guests join a waitlist and get an email when a table is ready. | Fills slow nights; handles full ones well |
| 6 | **Menu health** | Labels each dish Star, Quiet earner or "Drop it?", based on orders, rating and reorders | Simple menu engineering, no spreadsheets |
| 7 | **Autopilot rules** | "If more than 8 tickets are open, add 10 minutes to pickup times." "If a dish sells out, hide it." | The restaurant runs itself on busy nights |
| 8 | **Staff accounts & roles** | Kitchen, floor and manager logins, each seeing only their screens | Needed once a team uses it |
| 9 | **No-show protection** | Guests who have no-showed before must confirm, or leave a deposit once Stripe is live | Protects busy nights |
| 10 | **Custom domain** | Use their own domain (joeyskitchen.com) for the website | Looks fully their own |
| 11 | **AI tools** (last, as agreed) | Import a menu from a photo, a morning briefing, review reply drafts, plain-English search | The "wow" layer on top |

### Get found: website, SEO and social
Today the website has only a page title and description, no link-preview image, no Google business details, no sitemap, and a UUID web address. Social links are in the database but can't be edited. "Gallery" and "Blogs" are placeholders.

**Free.** Every restaurant gets these automatically. More restaurants ranking on Google also brings Restura more sign-ups.
| Feature | What it does |
|---|---|
| **Friendly web address** | `restura.app/r/joeys-kitchen`, chosen at signup and editable. Old UUID links redirect. |
| **Link previews** | A generated preview image (logo, name, a dish photo, theme colour) so shares on WhatsApp, Instagram, Facebook and iMessage look good |
| **Google details** | Restaurant structured data (address, phone, hours, menu link, cuisine, price range, average rating), so Google can show stars and hours |
| **Sitemap & robots** | Every restaurant's public pages listed for search engines |
| **Social links** | A Settings → Social & links page for Instagram, Facebook, TikTok, WhatsApp and Google Maps, shown on the website |
| **Gallery** | Upload up to 12 photos of the place (inside, the team, events), shown in the website mosaic alongside dish photos |
| **QR poster kit** | Printable "Scan to order / book" posters and table cards in the restaurant's colours |

**Pro: marketing that brings people back.**
| Feature | What it does |
|---|---|
| **Gallery, unlimited** | Unlimited photos, captions and featured photos, plus a full gallery page |
| **Stories (blog & events)** | Posts and event pages on the website ("Christmas set menu", "Live music Friday"), each with its own Google-friendly page, link preview, and an optional "Book for this event" button |
| **Social post maker** | One tap turns a dish, a deal or a story into ready-to-post images, sized for an Instagram post and story, in the restaurant's colours, with a caption to copy. Downloaded or shared from the phone. |
| **SEO controls** | Custom page titles and descriptions, a choice of preview image, and connecting Google Analytics or a Meta Pixel |
| **Custom domain** | (already listed above as #10) |

Later, once there are enough Pro customers to justify the API approval work:
- Google Business Profile sync (hours and menu pushed to Google Maps);
- posting directly to Instagram and Facebook.

### Build order, revised
- **Phase 1:** plans and locks.
- **Phase 1b (Free, cheap, helps every restaurant):** friendly address, link previews, Google details, sitemap, social links.
- **Phase 2:** Stripe billing.
- **Phase 3, in order:**
  1. Deals & codes
  2. Gallery (Free 12 / Pro unlimited)
  3. Stories (blog & events)
  4. Social post maker
  5. Win back unhappy guests
  6. "Your usual?"
  7. Table tab & split bill
  8. Live busy + waitlist
  9. Menu health
  10. Autopilot rules
  11. Staff accounts
  12. No-show protection
  13. SEO controls + custom domain
  14. AI tools (last)
- The QR poster kit fits in any gap; it's small.

**The 14-day trial includes all of Pro,** so new restaurants see the growth features working on their own data before they decide.

## Rules for changing plans
- **Trial:** `plan = PRO` and `planUntil = signup + 14 days`. A restaurant counts as Pro while `planUntil` is unset or in the future.
- **Pro ending:**
  - **Grace period:** 7 days with a banner saying "Pro ends on …".
  - **After that, Pro features lock.** All data is kept.
- **What guests see after a downgrade:**
  - **Table QR links still open the menu.** Orders come in as normal dine-in orders, so guests are never stopped.
  - **The website switches to the default theme** and shows "Powered by Restura".
  - **Reminder and "How was it?" emails stop.** The essential emails carry on.
- **Upgrading:** unlocks everything straight away, with all old data back.
- **Your existing restaurants start on Pro with no end date,** so nothing changes for current users.

## How it's built (Phase 1)
- **Database:** `Business.plan` (FREE | PRO, default PRO for the trial), `Business.planUntil DateTime?`, `Business.planNote String?` (your notes, such as "paid cash till March").
- **Feature list:** `lib/plans/features.ts`, a pure module tested with `node --test`.
  - A `FEATURES` list: id, name, one-line pitch, the plan it needs.
  - `planOf(business, now)` returns "FREE", "PRO" or "PRO_GRACE".
  - `can(business, feature, now)` returns true or false.
- **Server check:** `requireFeature(businessId, feature)` in `lib/plans/server.ts`. Every Pro action and route calls it before doing anything:
  - analytics, customers and the floor plan actions;
  - saving appearance;
  - the email rules, which skip Pro emails on Free;
  - table orders, which fall back to normal dine-in on Free.
- **Dashboard:**
  - The plan is passed down from the dashboard layout.
  - The sidebar's Pro tags come from `FEATURES`.
  - A locked Pro page shows an `UpgradeCard`: what the feature does, a short benefit list and Upgrade.
  - A trial or grace banner shows days left.
- **Settings → Plan:** shows the current plan, days left, a Free vs Pro comparison, and "Talk to us about Pro", which emails you with the restaurant's details.
- **Switching restaurants on by hand:** an `/admin` page that only Clerk user ids listed in `ADMIN_USER_IDS` can open. It lists restaurants with their plan, end date and notes, and lets you change them.
- **Website:** the "Powered by Restura" line on Free, and the default theme forced on Free.

## Phases
1. Plans and locks: trial, switching on by hand, Plan page, admin page.
2. Stripe billing.
3. New Pro features, in the order of the table above (1 → 11). Each gets its own short design and plan.

## Left to the builder
- The wording and look of the Upgrade card and the Plan page, following the existing Settings style.
- Exactly which actions inside each locked area need the check. Rule: every server action or route that reads or changes Pro data.

## Testing
- **Pure tests:** `planOf` and `can` (trial, grace, expired, no end date) and the email-kind filter by plan.
- **On a test copy:**
  - a Free "Zz" restaurant sees Upgrade cards, and its Pro actions are refused on the server;
  - a table-link order on Free still goes through;
  - switching it to Pro unlocks everything.
- **Database change:** applied only after the owner confirms, with the SQL shown.
