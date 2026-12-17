# Free & Pro Plans — Phase 1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Restaurants are on Free or Pro (with a 14-day trial). Pro features are locked in the dashboard and refused on the server for Free restaurants. Owners can see their plan and ask to upgrade; the platform admin can switch plans by hand.

**Architecture:**
- A pure module `lib/plans/features.ts` decides what each plan can do.
- One server helper, `requireFeature`, guards every Pro action and route.
- The dashboard layout passes the plan down through a small context, which the sidebar, the Upgrade cards and the banners read.
- No payments in this phase.

**Tech Stack:** Next.js 14 App Router, Prisma 5 with Postgres on Neon, Clerk v4, Tailwind/shadcn.

**Spec:** `docs/superpowers/specs/2026-12-16-free-and-pro-plans-design.md`

## Global Constraints
- Use `@restura/` imports. Pure tests are `*.test.mts` run with `node --test`: import `.ts` with its extension, and derive types locally.
- Existing restaurants keep full access: `plan` defaults to PRO and `planUntil` stays null for existing rows.
- New restaurants: PRO with `planUntil` = now + 14 days.
- Downgrades never delete data, and never stop guests ordering or booking.
- Server actions check `isOwner` first, then `requireFeature`. The admin page checks `ADMIN_USER_IDS`, a comma-separated list of Clerk user ids added by the user; Claude never reads its value.
- `prisma db push` runs only after the user approves it in AskUserQuestion, with the SQL shown.
- The user commits. Do not stage or commit.
- Rounding rule: controls rounded-full, boxes rounded-2xl. Loading: PageLoader for pages, skeletons for lists, Busy for buttons.

## Review Focus
1. **A table-QR order on a Free restaurant.** It must still be created, as a normal dine-in order without a table, never refused.
2. **Pro ending while the owner has a Pro page open.** The next server action is refused with a clear message, not a crash or a blank page.
3. **`planUntil` exactly now, and time zones.** `planOf` compares instants (UTC); grace is exactly 7 days.
4. **The public website on Free.** The default theme and "Powered by Restura" show even when a Pro theme is saved. The saved choice is kept for when they upgrade again.
5. **The admin page for a signed-in non-admin.** 404, never a list of restaurants.

---

### Task 1: Plan fields

**Files:** Modify `prisma/schema.prisma`; the business creation action (`actions/business/action.ts`, the create function used by `RegisterCard`).

**Interfaces:**
- Produces:
  - `enum Plan { FREE PRO }`
  - on `Business`: `plan Plan @default(PRO)`, `planUntil DateTime?`, `planNote String?`
- [ ] **Step 1:** Add the fields. In the create action, set `planUntil: new Date(Date.now() + 14 * 86_400_000)` for new restaurants.
- [ ] **Step 2:** Run `npx prisma validate`, then show the user the SQL from `npx prisma migrate diff --from-schema-datasource prisma/schema.prisma --to-schema-datamodel prisma/schema.prisma --script`. Expected: only ADD COLUMN and CREATE TYPE. Ask with AskUserQuestion; on a yes, run `npx prisma db push && npx prisma generate`.
- [ ] **Step 3:** Run `npx tsc --noEmit`. Expected: no errors.

### Task 2: Feature rules

**Files:** Create `lib/plans/features.ts`; Test `lib/plans/features.test.mts`.

**Interfaces:**
- Produces:
  - `type FeatureId = "analytics" | "customers" | "floor" | "tableOrdering" | "proEmails" | "themes" | "removeBranding"`.
  - `FEATURES: { id: FeatureId; name: string; pitch: string; perks: string[] }[]`. Every entry is Pro-only in this phase; the list grows with each later feature.
  - `GRACE_DAYS = 7`, `TRIAL_DAYS = 14`.
  - `planOf(b: { plan: "FREE" | "PRO"; planUntil: Date | null }, now: Date): "FREE" | "PRO" | "PRO_GRACE"`.
  - `can(b, feature: FeatureId, now: Date): boolean`: true when `planOf` isn't FREE.
  - `daysLeft(b, now): number | null`: whole days until `planUntil`, or the end of grace when in grace. Null when there's no end date.
  - `PRO_EMAIL_KINDS = ["booking-reminder", "review-request"]`.
- [ ] **Step 1: Write failing tests:**
  - PRO with null planUntil → "PRO";
  - PRO, ending tomorrow → "PRO";
  - PRO, ended 3 days ago → "PRO_GRACE";
  - PRO, ended 8 days ago → "FREE";
  - FREE → "FREE";
  - `can` is false only when FREE;
  - `daysLeft` is 14 at trial start, counts down to the end of grace while in grace, and is null with no end date;
  - every FEATURES entry has a name, a pitch and at least 2 perks.
- [ ] **Step 2:** Run `node --test lib/plans/features.test.mts`. Expected: FAIL.
- [ ] **Step 3:** Implement, with no imports.
- [ ] **Step 4:** Run again. Expected: PASS.

### Task 3: Server enforcement

**Files:**
- Create `lib/plans/server.ts`.
- Modify:
  - `actions/analytics/action.ts`
  - `actions/customers/action.ts`
  - `actions/floor/action.ts`
  - `actions/appearance/action.ts`
  - `services/email.service.ts`
  - `services/order.service.ts`
  - `app/restaurant/[slug]/layout.tsx` (or wherever the storefront theme is read)
  - `components/restaurant/storefront/StorefrontFooter.tsx`

**Interfaces:**
- Produces:
  - `class PlanError extends Error`, with the message "This is a Pro feature. Upgrade to keep using it."
  - `requireFeature(businessId: string, feature: FeatureId): Promise<void>`: loads `plan` and `planUntil` and throws `PlanError` when `can` is false.
  - `businessCan(businessId, feature): Promise<boolean>`, the same check without throwing.
- [ ] **Step 1: Server actions.** After the existing owner check, call `requireFeature` in:
  - analytics → "analytics";
  - customers → "customers";
  - floor (every exported action except the pure helpers) → "floor";
  - appearance: only when saving a non-default storefront palette or dashboard accent → "themes".
- [ ] **Step 2: Emails.** In `deliver()`, for kinds in `PRO_EMAIL_KINDS`, skip when the business isn't Pro: return `{ ok: false, error: "Pro email" }` with no log row. Add `plan` and `planUntil` to the `BUSINESS` select.
- [ ] **Step 3: Table orders.** In `createOrder`, when `tableId` is given and the business can't use "tableOrdering", drop the `tableId`. The order is still created as DINE_IN. `resolveTable` must not throw "Please choose your table" for Free restaurants that have tables.
- [ ] **Step 4: Website.** The theme read for the website uses `can(b, "themes") ? saved : DEFAULT_PALETTE`. The footer shows "Powered by Restura", linking to `/`, unless the business can "removeBranding". The saved theme is never overwritten.
- [ ] **Step 5:** Run `npx tsc --noEmit && npx next lint`. Expected: 0 errors.

### Task 4: Dashboard: plan context, locks and banners

**Files:**
- Create:
  - `components/dashboard/plan/PlanProvider.tsx`
  - `components/dashboard/plan/UpgradeCard.tsx`
  - `components/dashboard/plan/PlanBanner.tsx`
- Modify:
  - `app/(dashboard)/[restaurantId]/(routes)/layout.tsx`
  - `components/dashboard/NavigationSidebar.tsx`
  - the analytics, customers and table-status pages
  - the Appearance settings page and `settings/emails`

**Interfaces:**
- Produces:
  - `PlanProvider({ plan: { plan; planUntil: string | null } })`, plus `usePlan(): { tier: "FREE" | "PRO" | "PRO_GRACE"; can(f: FeatureId): boolean; daysLeft: number | null }`. It recomputes with `new Date()` on the client.
  - `UpgradeCard({ feature: FeatureId })`: a rounded-2xl panel with an icon, the feature name, its pitch, a perks list, and "Upgrade to Pro", linking to `settings/plan`.
  - `PlanBanner`: a thin bar under the navbar:
    - during the trial: "Pro trial — N days left";
    - in grace: "Your Pro plan has ended — features lock in N days";
    - both link to the Plan page;
    - nothing on plain Pro or Free.
- [ ] **Step 1:** In the layout, wrap the dashboard in `PlanProvider` using the business's fields, and render `PlanBanner`.
- [ ] **Step 2: Sidebar.**
  - Tag Analytics, Customers and Floor plan with a "Pro" chip for Free restaurants only; they stay clickable.
  - Remove the old blanket `premium` greying for built features, so Analytics becomes reachable.
  - Keep the unbuilt items (Messages, Gallery, Blogs, Users & teams) greyed with "Soon".
- [ ] **Step 3: Locked pages.** Each Pro page renders `<UpgradeCard feature=…/>` instead of its content when `!can(…)`.
  - The Appearance page shows the pickers, but a Free restaurant choosing a non-default theme gets the Upgrade card in a dialog.
  - The Emails page shows the two Pro emails' switches as locked, with a Pro chip.
- [ ] **Step 4:** Run `npx tsc --noEmit && npx next lint`. Expected: 0 errors.

### Task 5: Settings → Plan page and "Talk to us"

**Files:**
- Create:
  - `app/(dashboard)/[restaurantId]/(routes)/settings/plan/page.tsx`
  - `components/dashboard/plan/PlanPage.tsx`
  - `actions/plan/action.ts`
- Modify:
  - `components/dashboard/settings/SettingsNav.tsx`: replace the "Payments (Pro)" placeholder with "Plan" (CreditCard icon)
  - `CommandSearch.tsx`: add "Plan"

**Interfaces:**
- Produces `requestUpgrade(businessId, message?: string): Promise<{ ok: boolean }>`, owner only.
  - It sends an email to `PLAN_REQUEST_TO` (a new environment setting the user adds; skip and return ok:false if it's missing). The email has the restaurant name and id, the owner's email and the message.
  - It goes through `sendViaProvider` from `lib/email/provider.ts`.
  - It's limited to one request per restaurant per hour, via a `planNote` timestamp line or an EmailLog key `upgrade-request:<id>:<yyyy-mm-dd-hh>`.
- **The page:**
  - A current-plan card: plan name, "Trial ends …" or "Renews by arrangement", days left.
  - A Free vs Pro comparison built from the spec's tables, with Free features as plain ticks, current Pro features listed, and the coming features under "Coming to Pro".
  - "Talk to us about Pro": a dialog with an optional message, Busy while sending, then a success toast.
- [ ] **Step 1:** Implement.
- [ ] **Step 2:** Run `npx tsc --noEmit && npx next lint`. Expected: 0 errors.

### Task 6: Admin page for switching plans by hand

**Files:**
- Create:
  - `app/admin/page.tsx`
  - `components/admin/PlanTable.tsx`
  - `actions/admin/action.ts`
- Modify: nothing in `middleware.ts` (the page needs sign-in, which is the default).

**Interfaces:**
- Produces:
  - `isAdmin(): Promise<boolean>`: the Clerk `auth().userId` is in `ADMIN_USER_IDS`, split on commas and trimmed.
  - `listPlans()`: admin only. Returns id, name, owner email, plan, planUntil, planNote and createdAt for every restaurant.
  - `setPlan(id, { plan, planUntil: string | null, planNote })`: admin only. Validates the inputs.
- **The page:**
  - It calls `notFound()` unless the user is an admin.
  - A table with search, showing each restaurant's tier ("Pro", "Pro trial · 9 days", "Grace", "Free").
  - Each row has an Edit dialog: plan select, end date (or "no end date"), note.
- [ ] **Step 1:** Implement.
- [ ] **Step 2:** Run `npx tsc --noEmit && npx next lint`. Expected: 0 errors.

### Task 7: Check it on a test copy, then hand over
- [ ] **Step 1:** On a scratch copy (with the owner bypass and public test routes), create a "Zz Plan Test" restaurant with `plan FREE`. Check:
  - the Analytics, Customers and Floor plan pages show Upgrade cards;
  - calling their actions directly is refused with PlanError;
  - a table-link order is created without a table;
  - the website shows the default theme and "Powered by Restura";
  - the Pro emails are skipped.
- [ ] **Step 2:** Switch Zz to PRO with `planUntil` 3 days ago. Expected: the grace banner, and everything works. Then 10 days ago. Expected: locked again.
- [ ] **Step 3:** Delete all Zz rows.
- [ ] **Step 4:** Take screenshots at 1280 and 390, light and dark: an Upgrade card, the Plan page, the banner and the admin page.
- [ ] **Step 5:** Run all `node --test` files, `npx tsc --noEmit` and `npx next lint`. Expected: 0 failures, 0 errors.
- [ ] **Step 6:** Give the user the setup list: `ADMIN_USER_IDS` (their Clerk user id) and `PLAN_REQUEST_TO` (where upgrade requests go).
