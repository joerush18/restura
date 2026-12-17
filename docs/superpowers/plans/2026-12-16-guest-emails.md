# Guest Emails Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Automatic, branded guest emails for order and booking events, sent through Resend's free plan, with a Settings → Emails page.

**Architecture:**
- Pure modules in `lib/email/` decide whether an email should go, its duplicate key and its content. These run under `node --test`.
- One server module, `services/email.service.ts`, loads the data, checks the switches, the opt-outs and the log, and calls a provider file. The provider file is the only part that talks to Resend.
- Every place an order or booking is created or changes status calls `emailFor…` after the database write. Failures are logged and never thrown.
- A daily Vercel scheduled job sends tomorrow's reminders and retries failures.

**Tech Stack:** Next.js 14 App Router, Prisma 5 with Postgres on Neon, Resend's web API through `fetch` (no new npm package), Vercel Cron.

**Spec:** `docs/superpowers/specs/2026-12-16-guest-emails-design.md`

## Global Constraints
- Use `@restura/` imports. Tests are `*.test.mts` run with `node --test`. Inside tests, import `.ts` files with their extension, and derive types locally rather than `import type` (the lint rule flags it).
- No new npm dependencies.
- Email never blocks: each send is wrapped in try/catch, so the calling action's result and speed are unchanged apart from one awaited call.
- Server actions in `"use server"` files check `isOwner(businessId)` (`lib/auth/owner.ts`).
- Settings come from the environment. The owner adds them; Claude never reads or writes their values: `RESEND_API_KEY`, `EMAIL_FROM`, `CRON_SECRET`, `NEXT_PUBLIC_APP_URL`.
  - If `RESEND_API_KEY` or `EMAIL_FROM` is missing, every email is logged as SKIPPED with error "Email not set up". Nothing throws.
- Real sends go only to the owner's own address ("Send me a test") or to throwaway "Zz …" orders and bookings that the tester creates with their own address. Delete only those test rows afterwards.
- `prisma db push` runs only after the user approves it in AskUserQuestion, with the SQL preview shown.
- The user commits. Do not stage, commit or push.
- Controls are rounded-full and boxes rounded-2xl. Loading uses the Busy spinner on buttons and skeleton rows for lists.

## Review Focus
1. **Status changes made with `updateMany`.** These are auto-deliver, auto-cancel, accepting or declining from a notification, and the floor plan's "guests left". Each must still produce its email, exactly once.
2. **Two dashboards running the same automatic rule at once.** The unique `dedupeKey` must stop a second email. The race on insert must be caught, not thrown.
3. **Guests with odd or blank emails.** Trim and lowercase them. A string that isn't an email is logged as SKIPPED ("No valid email") and never sent.
4. **The Resend free plan's 100-a-day limit (HTTP 429).** It's logged as FAILED, so the daily job retries it. It's never marked SENT.
5. **Restaurant with no time zone or logo.** Fall back to UTC and to a text heading. The reminder job must not crash on one bad restaurant; it carries on to the next.

---

### Task 1: Database tables and fields

**Files:**
- Modify: `prisma/schema.prisma`

**Interfaces:**
- Produces:
  - `EmailLog` model: `id` (uuid), `businessId`, `kind` String, `to` String, `dedupeKey` String @unique, `status` String (SENT|FAILED|SKIPPED), `attempts` Int @default(1), `error` String?, `orderId` String?, `bookingId` String?, `createdAt`, `updatedAt` @updatedAt. Add @@index([businessId, createdAt]) and @@map("email_logs").
  - `EmailOptOut` model: `id`, `businessId`, `email`, `createdAt`, @@unique([businessId, email]), @@map("email_opt_outs").
  - On `Business`: `emailsOff String[] @default([])`, `timeZone String?`, and relations `emailLogs EmailLog[]` and `emailOptOuts EmailOptOut[]`, both with onDelete: Cascade on the child side.

- [ ] **Step 1:** Add the models and fields above.
- [ ] **Step 2:** Run `npx prisma format && npx prisma validate`. Expected: "The schema … is valid".
- [ ] **Step 3:** Show the user the SQL from `npx prisma migrate diff --from-schema-datasource prisma/schema.prisma --to-schema-datamodel prisma/schema.prisma --script`. Ask with AskUserQuestion. Only on a yes, run `npx prisma db push`. Expected: "Your database is now in sync".
- [ ] **Step 4:** Run `npx prisma generate && npx tsc --noEmit`. Expected: no errors.

### Task 2: Rules — what goes, when, and its duplicate key

**Files:**
- Create: `lib/email/rules.ts`
- Test: `lib/email/rules.test.mts`

**Interfaces:**
- Produces:
  - `EMAIL_KINDS`: a readonly list of `"order-received" | "order-ready" | "order-cancelled" | "booking-received" | "booking-confirmed" | "booking-cancelled" | "booking-reminder" | "review-request" | "owner-booking-request"`. Each comes with a `label` and a `hint` for the settings page.
  - `type EmailKind`.
  - `orderEmailFor(event: "created" | OrderStatus, o: { orderType: string; tableId: string | null }): EmailKind | null`.
  - `bookingEmailFor(event: "created" | BookingStatus): EmailKind[]`. "created" returns `["booking-received","owner-booking-request"]`.
  - `dedupeKey(kind: EmailKind, id: string): string` returns `${kind}:${id}`. The reminder key adds the booking date: `booking-reminder:<id>:<yyyy-mm-dd>`.
  - `cleanEmail(raw: string): string | null`: trims, lowercases and checks the address has the shape `x@y.z`.
  - `needsReminder(b: { status: string; createdAt: Date; bookingDate: Date }, tomorrowUtcMidnight: Date): boolean`.
  - `tomorrowIn(timeZone: string | null, now: Date): Date`: the UTC midnight of tomorrow's date in that zone, using `Intl.DateTimeFormat`. An invalid or null zone means UTC.
  - `REVIEW_COOLDOWN_DAYS = 30`.

- [ ] **Step 1: Write the failing tests**, one per rule:
  - created TAKEAWAY → "order-received";
  - created DINE_IN with a tableId → null;
  - created DINE_IN without a tableId → "order-received";
  - READY TAKEAWAY → "order-ready"; READY DELIVERY → null; READY DINE_IN → null;
  - CANCELLED with a table → null; CANCELLED without → "order-cancelled";
  - DELIVERED without a table → "review-request"; CONFIRMED and PREPARING → null;
  - booking: created → [received, owner]; CONFIRMED → [confirmed]; CANCELLED → [cancelled]; COMPLETED → ["review-request"]; SEATED and NO_SHOW → [];
  - `cleanEmail`: " A@B.co " → "a@b.co"; "nope" → null; "" → null;
  - `needsReminder`: CONFIRMED, booked 3 days before, for tomorrow → true. Booked 5 hours before → false. PENDING → false. A date that isn't tomorrow → false.
  - `tomorrowIn`:
    - "Australia/Sydney" at 2026-12-16T20:00Z (7am on the 17th in Sydney) → 2026-12-18T00:00Z;
    - null at the same instant → 2026-12-17T00:00Z;
    - "Not/AZone" → treated as UTC.
- [ ] **Step 2:** Run `node --test lib/email/rules.test.mts`. Expected: FAIL (module not found).
- [ ] **Step 3:** Implement the functions above, with no imports.
- [ ] **Step 4:** Run it again. Expected: all pass.

### Task 3: Templates — branded HTML, text and calendar file

**Files:**
- Create: `lib/email/templates.ts`, `lib/email/ics.ts`
- Test: `lib/email/templates.test.mts`, `lib/email/ics.test.mts`

**Interfaces:**
- Consumes: `EmailKind` (Task 2).
- Produces:
  - `type Brand = { name: string; logo: string | null; address: string | null; phone: string | null; color: string; siteUrl: string; businessId: string }`.
  - `BRAND_COLORS: Record<StorefrontPalette id, hex>`, one solid hex per palette in `lib/themes.ts`. Pick each to match that palette's primary.
  - `renderEmail(kind, brand, data): { subject: string; html: string; text: string }`. `data` is a union: an order view (orderNumber, customerName, orderType, items[{title, qty, price}], subtotal, deliveryCharge, total, status) or a booking view (bookingNumber, customerName, date, startTime, endTime, guests, specialRequests).
  - `bookingIcs(b, brand): string`.
- Rules for the content:
  - **HTML:** table layout with inline styles, at most 600px wide, no web fonts. Every guest-supplied value is HTML-escaped.
  - **Footer:** restaurant name, address and phone. "Reply to this email to reach <name>."
  - **Links:**
    - order-received: a "Track your order" button to `${siteUrl}/restaurant/${businessId}/track?code=${orderNumber}`;
    - review-request: a "Leave a review" button to `/restaurant/${businessId}/review`, and an "Unsubscribe" link to `/api/email/unsubscribe?b=<businessId>&e=<email>&t=<token>`. The token is made in Task 4; `data` carries `unsubscribeUrl`.
  - **Subjects:**
    - order-received: "Order received — <name> #<short>"
    - order-ready: "Your order is ready for pickup"
    - order-cancelled: "Your order was cancelled"
    - booking-received: "We've got your booking request"
    - booking-confirmed: "You're booked — <date> at <time>"
    - booking-cancelled: "Your booking was cancelled"
    - booking-reminder: "See you tomorrow at <time>"
    - review-request: "How was <name>?"
    - owner-booking-request: "New booking request — <guest>, <guests> people"
  - **ICS:** a VCALENDAR with one VEVENT. Fields: UID `<bookingNumber>@restura`, DTSTART and DTEND as floating local time (`YYYYMMDDTHHMMSS`), SUMMARY "Table at <name>", LOCATION address. Lines end in CRLF. Commas and semicolons are escaped.

- [ ] **Step 1: Write the failing tests:**
  - each kind renders a non-empty subject, HTML and text;
  - a guest name `<script>` comes out escaped in the HTML;
  - the order-received HTML contains the track URL with the code;
  - the review-request HTML contains the unsubscribe URL;
  - no logo → the name appears as the heading text;
  - the ICS contains `DTSTART:20261224T190000`, CRLF line endings and the escaped `LOCATION`.
- [ ] **Step 2:** Run `node --test lib/email/templates.test.mts lib/email/ics.test.mts`. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run again. Expected: pass.

### Task 4: Provider and email service

**Files:**
- Create: `lib/email/provider.ts`, `lib/email/token.ts`, `services/email.service.ts`
- Test: `lib/email/token.test.mts`

**Interfaces:**
- Consumes: Tasks 1–3.
- Produces:
  - `sendViaProvider(msg: { to: string; from: string; replyTo?: string; subject: string; html: string; text: string; attachments?: { filename: string; content: string }[] }): Promise<{ ok: true; id: string } | { ok: false; error: string; retry: boolean }>`.
    - It POSTs to `https://api.resend.com/emails` with a Bearer `RESEND_API_KEY`. Attachments are sent as base64 `content`.
    - A 429 or 5xx means `retry: true`; other 4xx means false.
    - Add this comment: `// shortcut: Resend only; swap this file for SES at ~3k emails/month`.
  - **Sender:** the From name is `"<business name> via Restura"`, using the address part of `EMAIL_FROM`. Strip `"`, `<` and `>` from the name. Reply-to is `business.email`.
  - `unsubscribeToken(businessId, email): string`: an HMAC-SHA256 with secret `CRON_SECRET`, hex, first 32 characters. `verifyUnsubscribe(businessId, email, token): boolean` compares in constant time.
  - In `services/email.service.ts`:
    - `emailForOrder(orderId: string, event: "created" | OrderStatus): Promise<void>`
    - `emailForBooking(bookingId: string, event: "created" | BookingStatus): Promise<void>`
    - `sendReminder(bookingId: string, tomorrow: Date): Promise<void>`
    - `retryFailed(limit = 50): Promise<number>`
    - `sendTestEmail(businessId: string, kind: EmailKind): Promise<{ ok: boolean; error?: string }>`. It sends sample data to `Business.email`, uses a `test:<kind>:<timestamp>` key, and never checks the switches.
  - Each `emailFor…` does the following, all inside one try/catch that only logs:
    1. Load the row with its business and items.
    2. Get the kinds from Task 2.
    3. For each kind:
       - skip it if it's in `business.emailsOff`;
       - for review-request, skip it if the guest has opted out, or if a SENT review-request to the same email and business exists within `REVIEW_COOLDOWN_DAYS`;
       - `cleanEmail` the address, or log SKIPPED;
       - owner-booking-request goes to `business.email` instead.
    4. Create the `EmailLog` row first. On a unique-constraint error (Prisma code P2002), stop: it's already sent or in progress.
    5. Send, then update the row to SENT or FAILED with the error.
  - `retryFailed` re-renders and re-sends FAILED rows where `attempts < 3`, and increments `attempts`. `orderId` and `bookingId` on the log row make re-rendering possible.
- [ ] **Step 1:** Write failing tests for the token: the same inputs give the same token; a different email fails `verifyUnsubscribe`; the token is 32 hex characters.
- [ ] **Step 2:** Run `node --test lib/email/token.test.mts`. Expected: FAIL. Implement it, then run again. Expected: PASS.
- [ ] **Step 3:** Implement the provider and the service. Then run `npx tsc --noEmit`. Expected: no errors.

### Task 5: Connect every place an order or booking changes

**Files:**
- Modify:
  - `services/order.service.ts` (`createOrder`, `updateOrderStatus`, `applyOrderRules`)
  - `services/booking.service.ts` (`createBooking`, `updateBookingStatus`)
  - `actions/notifications/action.ts` (`actOnNotification`)
  - `actions/floor/action.ts` (`guestsLeft`)

**Interfaces:**
- Consumes: `emailForOrder`, `emailForBooking` (Task 4).

- [ ] **Step 1:** Add the calls:
  - In `createOrder`, after it is created: `await emailForOrder(order.id, "created")`.
  - In `updateOrderStatus`: `await emailForOrder(id, status)` after the update.
  - In `createBooking`: `await emailForBooking(booking.id, "created")`.
  - In `updateBookingStatus`: `await emailForBooking(id, status)`.
- [ ] **Step 2:** Handle the `updateMany` sites, so each email goes out once:
  - **`applyOrderRules` auto-deliver:** first `findMany` the READY ids that match the same filter, then run `updateMany` per id with `status: "READY"` in the where clause. For each row where count is 1, call `emailForOrder(id, "DELIVERED")`.
  - **Auto-cancel:** inside the existing loop, when `r.count` is 1, call `emailForOrder(o.id, "CANCELLED")`.
  - **`actOnNotification`:**
    - accept → no email (CONFIRMED sends nothing);
    - confirm or decline → when `changed`, call `emailForBooking(note.bookingId, "CONFIRMED" | "CANCELLED")`.
  - **`guestsLeft`:** `findMany` the SEATED bookings on the table, `updateMany` as now, then call `emailForBooking(id, "COMPLETED")` for each.
  - **Leave alone:** `applyBookingRules` NO_SHOW and `seatBooking` SEATED, since neither sends an email.
- [ ] **Step 3:** Run `npx tsc --noEmit && npx next lint`. Expected: 0 errors.
- [ ] **Step 4: Check it on a test copy.** Use a copy of the project, without `RESEND_API_KEY` set. Then:
  - place a "Zz" TAKEAWAY order and move it through READY, then CANCEL another one;
  - book a "Zz" booking and confirm it;
  - check `EmailLog` has the expected kinds, all SKIPPED with "Email not set up", and no duplicates after running the automatic rules twice;
  - delete the Zz rows and their log rows.

### Task 6: Daily job, unsubscribe link and time zone capture

**Files:**
- Create:
  - `app/api/cron/emails/route.ts`
  - `app/api/email/unsubscribe/route.ts`
  - `actions/email/action.ts`, part 1: `saveTimeZone`
- Modify:
  - `vercel.json`: add `"crons": [{ "path": "/api/cron/emails", "schedule": "0 7 * * *" }]`
  - `middleware.ts`: make `/api/cron/emails` and `/api/email/unsubscribe` public
  - the dashboard layout client wrapper (where `LiveFeedProvider` mounts): call `saveTimeZone` once per session

**Interfaces:**
- Produces:
  - **The cron GET route:** returns 401 unless `Authorization` is `Bearer ${CRON_SECRET}`. For each business, it works out `tomorrowIn(timeZone)` and finds CONFIRMED bookings on that date where `needsReminder` holds, then calls `sendReminder` for each. Each business is in its own try/catch. Then it calls `retryFailed()`. Response: `{ reminders: n, retried: m }`.
  - **The unsubscribe GET route:** verifies the token, upserts `EmailOptOut`, and returns a small HTML page: "You won't get review requests from <name> again." A bad token gets a 400 page.
  - **`saveTimeZone(businessId, tz)`:** owner only. It stores the value only if it's a valid IANA zone (test with `Intl.DateTimeFormat(undefined, { timeZone: tz })` inside try/catch) and differs from the stored one.
- [ ] **Step 1:** Implement.
- [ ] **Step 2:** Run `npx tsc --noEmit && npx next lint`. Expected: 0 errors.
- [ ] **Step 3: Check on the test copy:**
  - the cron route without the header → 401;
  - with the header → JSON;
  - the unsubscribe route with a token made by `unsubscribeToken` → the page, plus an opt-out row (delete it afterwards);
  - a wrong token → 400.

### Task 7: Settings → Emails page

**Files:**
- Create:
  - `app/(dashboard)/[restaurantId]/(routes)/settings/emails/page.tsx`
  - `components/dashboard/settings/EmailSettings.tsx`
- Modify:
  - `actions/email/action.ts`, part 2
  - `components/dashboard/settings/SettingsNav.tsx`: add `{ href: "emails", label: "Emails", icon: Mail }` after "Alerts & sounds"
  - `components/dashboard/search/CommandSearch.tsx`: add `{ label: "Emails", href: "settings/emails", icon: Mail }`

**Interfaces:**
- Produces, as owner-only actions:
  - `getEmailSettings(businessId)` returns `{ off: string[]; ready: boolean; recent: EmailLog[] (last 50) }`. `ready` is true when the env settings are present. Only true or false is returned, never the values.
  - `setEmailEnabled(businessId, kind, on)`
  - `previewEmail(businessId, kind)` returns `{ subject, html }` with sample data
  - `sendTestEmail(businessId, kind)`
- **The page:**
  - Wrapped in a `SettingsSection` titled "Emails", with the hint "Sent automatically to guests. Replies go to your email."
  - If not `ready`: a warning box saying "Emails aren't set up yet — they're being logged but not sent."
  - One row per kind, with:
    - its label and hint;
    - a switch;
    - "Preview", which opens a Dialog with the HTML in a sandboxed `<iframe srcDoc>`;
    - "Send me a test", with a Busy spinner and a toast.
  - Below that, "Recent emails": a list of kind, recipient, time and a status chip (Sent / Failed / Skipped, with the error on hover), with skeleton rows while loading.
- [ ] **Step 1:** Implement.
- [ ] **Step 2:** Run `npx tsc --noEmit && npx next lint`. Expected: 0 errors.
- [ ] **Step 3: Check visually** on the test copy at 1280px and 390px wide, light and dark: open a preview, switch one email off, then on again.

### Task 8: Final checks and hand-over
- [ ] **Step 1:** Run all tests: `for f in $(find lib -name "*.test.mts"); do node --test $f; done`. Expected: 0 failures.
- [ ] **Step 2:** Run `npx tsc --noEmit` and `npx next lint`. Expected: 0 errors.
- [ ] **Step 3:** Give the user the setup list:
  1. Create a Resend account and verify your sending domain.
  2. Add these to `.env` and to Vercel: `RESEND_API_KEY`, `EMAIL_FROM` (for example `Restura <orders@yourdomain>`), `CRON_SECRET` (any long random string), `NEXT_PUBLIC_APP_URL`.
  3. Redeploy.
  4. Use "Send me a test" on the Emails page.
