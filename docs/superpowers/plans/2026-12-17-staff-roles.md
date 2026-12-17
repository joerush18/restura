# Staff Users and Roles Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let a restaurant owner invite staff by email, give each a built-in or custom role, and have every page, action and API route enforce that role's permissions.

**Architecture:** A pure permission module (`lib/team/permissions.ts`) defines permissions, built-in roles and plan limits. A server access layer (`lib/auth/access.ts`) resolves "who is this Clerk user in this restaurant" once per request (owner or `StaffMember`) and replaces the owner-only checks. Settings → Team manages members and custom roles; a `/join/[token]` page links a Clerk user to an invite.

**Tech Stack:** Next 14.0.4 App Router, Clerk v4 (`auth()`, `currentUser()`), Prisma 5.22 with `db push` on Neon, Tailwind + shadcn, Resend via `lib/email/provider.ts`, node:test for `lib/`.

**Spec:** `docs/superpowers/specs/2026-12-17-staff-roles-design.md`

## Global Constraints

- Imports use `@restura/`; controls `rounded-full`, boxes `rounded-2xl`; busy buttons use `<Busy>`.
- The database is shared with production: `npx prisma db push` only after the owner approves it.
- The owner commits and opens PRs themselves: no `git add`/commit steps; each task ends with checks only.
- Checks: `npx tsc --noEmit` (ignore `.next/types`), `npx next lint` on changed files, and the full test loop
  `for f in $(find lib -name "*.test.mts"); do node --test $f; done` must be all pass.
- Tests import `./x.ts` and live beside the module in `lib/`.
- Free plan: max **2 staff** (Invited + Active); custom roles are Pro only. Feature id for gating: `"team"`.
- Built-in role keys: `admin`, `manager`, `floor`, `reception`, `kitchen`. Permission ids exactly as in the spec table.
- Owner-only (no permission grants them): Plan, Payments/Stripe, `requestUpgrade`, changing the owner.
- A refused action throws `new Error("Not allowed")` (same as today); a refused page calls `notFound()`.

## Review Focus

1. **Cross-restaurant ids:** an action given a record id (order, table, bill, booking, menu) must check access against *that record's* `businessId`, never a client-sent one. Pinned by the guard test in Task 4.
2. **Disabled or removed mid-shift:** the next action from that person fails, with no cached access across requests (React `cache` is per request only). Pinned in Task 3's tests of `resolveAccess`.
3. **Email matching on join:** case and whitespace differences match; an unverified Clerk email never matches. Pinned in Task 6's `matchInviteEmail` tests.
4. **Privilege escalation:** an Admin (not owner) can't create/edit Admins, can't touch the owner, can't grant permissions outside `PERMISSIONS`. Pinned in Task 6's `canManageMember` tests.
5. **Downgrade to Free with 3+ staff:** only the 2 earliest-joined keep access; custom-role members fall back to the base role. Pinned in Task 1's `effectivePermissions` / `withinStaffLimit` tests.

---

### Task 1: Permission rules (pure)

**Files:**
- Create: `lib/team/permissions.ts`
- Test: `lib/team/permissions.test.mts`
- Modify: `lib/plans/features.ts` (add a `"team"` feature entry: name "Team", pitch about staff accounts, perks "Unlimited staff", "Custom roles", "See who did what")

**Interfaces — Produces:**
```ts
export type Permission = "orders.view" | "orders.take" | "orders.status" | "orders.cancel" | "bills.pay"
  | "floor.view" | "floor.seat" | "floor.layout" | "bookings.view" | "bookings.manage"
  | "kitchen.view" | "kitchen.pause" | "menu.availability" | "menu.manage" | "deals.manage"
  | "customers.view" | "analytics.view" | "settings.manage" | "team.manage";
export const PERMISSION_GROUPS: { name: string; items: { id: Permission; label: string }[] }[]; // checklist order
export const PERMISSIONS: Permission[];                       // flat, from the groups
export type BuiltInRole = "admin" | "manager" | "floor" | "reception" | "kitchen";
export const BUILT_IN_ROLES: Record<BuiltInRole, { name: string; blurb: string; permissions: Permission[] }>;
export const FREE_STAFF_LIMIT = 2;
export function cleanPermissions(input: unknown): Permission[];   // keeps only known ids, de-duplicated, PERMISSIONS order
export function effectivePermissions(m: { role: string; custom: { permissions: string[]; basedOn: string } | null }, pro: boolean): Permission[];
export function withinStaffLimit<T extends { id: string; joinedAt: Date | null; invitedAt: Date }>(members: T[], pro: boolean): Set<string>; // ids that keep access
export function firstAllowedPath(perms: Permission[]): string;  // "" | "orders" | "table-status" | "kitchen" | "bookings" | ...
export const PAGE_PERMISSION: Record<string, Permission | "owner">; // sidebar href → permission
```

- [ ] **Step 1: Write the failing tests** — `permissions.test.mts`:
  - `built-in roles match the spec table`: `BUILT_IN_ROLES.floor.permissions` includes `floor.seat`, `bills.pay`, excludes `floor.layout`; `kitchen` is exactly `["orders.view","orders.status","kitchen.view","kitchen.pause","menu.availability"]`; `admin` has every `PERMISSIONS` id; `manager` = admin minus `team.manage`.
  - `cleanPermissions drops unknown ids and duplicates`: `cleanPermissions(["floor.seat","x","floor.seat",3])` → `["floor.seat"]`; non-array → `[]`.
  - `custom roles fall back to their base role on Free`: custom `{permissions:["menu.manage"], basedOn:"kitchen"}` → Pro gives `["menu.manage"]`, Free gives `BUILT_IN_ROLES.kitchen.permissions`; unknown `role` → `[]`.
  - `Free keeps the 2 earliest-joined staff`: 3 members joined day 1, 2, 3 → Free set has days 1 and 2; Pro has all 3; not-yet-joined invites sort by `invitedAt` after joined ones.
  - `staff land on their first allowed page`: with `analytics.view` → `""`; otherwise the first allowed of `table-status → kitchen → bookings → orders`, so Kitchen → `"kitchen"`, Floor staff → `"table-status"`, Reception → `"table-status"`; `[]` → `"none"` (the home page shows a "No access yet — ask the owner" card).
- [ ] **Step 2:** `node --test lib/team/permissions.test.mts` — Expected: FAIL (module not found).
- [ ] **Step 3:** Implement. `PAGE_PERMISSION`: `"" → analytics.view`, `analytics → analytics.view`, `customers → customers.view`, `reviews → customers.view`, `orders → orders.view`, `notifications → orders.view`, `bookings → bookings.view`, `table-status → floor.view`, `kitchen → kitchen.view`, `waiter → orders.take`, `deals → deals.manage`, `club → deals.manage`, `categories → menu.manage`, `menues → menu.manage`, `create_menu → menu.manage`, `settings → settings.manage`, `team → team.manage`, `settings/plan → owner`, `settings/payments → owner`.
- [ ] **Step 4:** Run the test — Expected: PASS; then the full loop — all pass.

### Task 2: Schema (needs the owner's approval to push)

**Files:** Modify `prisma/schema.prisma`.

**Interfaces — Produces:** Prisma models used by Tasks 3, 6, 9.
```prisma
enum StaffStatus { INVITED ACTIVE DISABLED }
model StaffMember {
  id String @id @default(uuid())
  businessId String
  business Business @relation(fields: [businessId], references: [id], onDelete: Cascade)
  email String            /// lower-cased, trimmed
  name String?            /// from Clerk on join
  userId String?          /// Clerk user id, set on join
  role String             /// a BuiltInRole key, or "custom"
  customRoleId String?
  customRole StaffRole? @relation(fields: [customRoleId], references: [id], onDelete: Restrict)
  status StaffStatus @default(INVITED)
  inviteHash String?      /// sha256 of the join token
  inviteExpires DateTime?
  invitedAt DateTime @default(now())
  joinedAt DateTime?
  lastSeenAt DateTime?
  @@unique([businessId, email])
  @@index([userId])
  @@map("staff_members")
}
model StaffRole {
  id String @id @default(uuid())
  businessId String
  business Business @relation(fields: [businessId], references: [id], onDelete: Cascade)
  name String
  basedOn String          /// BuiltInRole key it was duplicated from
  permissions String[]
  createdAt DateTime @default(now())
  members StaffMember[]
  @@unique([businessId, name])
  @@map("staff_roles")
}
```
Add `staff StaffMember[]` and `staffRoles StaffRole[]` to `Business`; add `actorName String?` to `ActivityLog`.

- [ ] **Step 1:** Edit the schema; `npx prisma format` and `npx prisma validate` — Expected: valid.
- [ ] **Step 2:** **Ask the owner** to approve pushing (adds 2 tables, 1 enum, 1 nullable column; no data changes). On yes: `npx prisma db push` then `npx prisma generate` — Expected: "in sync".

### Task 3: Access layer

**Files:**
- Create: `lib/auth/access.ts` (server-only), `lib/team/resolve.ts` (pure, testable), `lib/team/resolve.test.mts`
- Modify: `lib/auth/owner.ts` (keep `isOwner`/`requireOwner` for owner-only uses; add a doc line pointing to access.ts)

**Interfaces — Produces:**
```ts
// lib/team/resolve.ts (pure)
export type Access = { kind: "owner" | "staff"; userId: string; memberId: string | null; name: string; role: string; permissions: Permission[] };
export function resolveAccess(input: { userId: string; ownerId: string; pro: boolean;
  member: { id: string; name: string | null; email: string; role: string; status: string; custom: {...} | null } | null;
  keeps: boolean /* member is inside withinStaffLimit */ }): Access | null;
// lib/auth/access.ts (server)
export const getAccess: (businessId: string) => Promise<Access | null>;  // React cache(); also bumps lastSeenAt at most every 5 min
export async function can(businessId: string, p: Permission): Promise<boolean>;
export async function assertCan(businessId: string, p: Permission): Promise<Access>; // throws Error("Not allowed")
export async function requireAccess(businessId: string, p?: Permission | "owner"): Promise<Access>; // pages: sign-in redirect / notFound()
```
- [ ] **Step 1: Tests** — `resolve.test.mts`: owner gets `kind:"owner"`, every permission, name "Owner"; ACTIVE member gets their role's permissions and name (fallback: email before "@"); INVITED, DISABLED or `keeps:false` → `null`; no member and not owner → `null`.
- [ ] **Step 2:** Run — FAIL. **Step 3:** Implement both files (`getAccess` loads business `{ownerId, plan, planUntil}`, the member by `{businessId, userId}`, and — only for staff on Free — the member list to compute `withinStaffLimit`). **Step 4:** Run — PASS; full loop passes.

### Task 4: Enforce permissions everywhere

**Files:** every caller of `isOwner`/`requireOwner` (listed below), plus pages that had no check, plus `lib/team/guard.test.mts`.

**Interfaces — Consumes:** `assertCan`, `requireAccess`, `can` from Task 3.

Mapping (action → permission; "owner" = keep `isOwner`/`requireOwner`):

| File | Functions → permission |
|---|---|
| `actions/order/action.ts` | `updateOrderStatus` → `orders.status`, and `orders.cancel` when status is CANCELLED; `markPaidAtCounter` → `bills.pay` |
| `actions/counter/action.ts` | `counterData`, `placeCounterOrder`, `counterQuote` → `orders.take`; `dealsForBill`, `settle` → `bills.pay`; `tableBill`, `listOpenBills` → `floor.view` |
| `actions/floor/action.ts` | `getFloor`, `floorStamp`, `floorActivity` → `floor.view`; `seatWalkIn`, `seatBooking`, `guestsLeft`, `tableReady`, `moveBooking`, `autoAssign` → `floor.seat`; `saveLayout`, `saveTable` → `floor.layout` |
| `actions/kitchen/action.ts` | `getKitchenTickets`, `getAcceptingOrders` → `kitchen.view`; `setAcceptingOrders` → `kitchen.pause` |
| `actions/notifications/action.ts` | get/mark/delete → `orders.view`; `actOnNotification` → `orders.status` |
| `actions/live/action.ts` | `getDashboardOrders` → `orders.view`; `getReceiptHeader` → `orders.view`; `getActivitySince` → `floor.view` |
| `actions/search/action.ts` | `searchDashboard` → any access (filtered in Task 10); `getPendingOrders` → `orders.view`; `setMenuAvailability` → `menu.availability` |
| `actions/menu/action.ts`, `actions/category/action.ts` | all → `menu.manage` |
| `actions/deals/action.ts`, `actions/club/action.ts` | all → `deals.manage` |
| `actions/customers/action.ts` | → `customers.view` |
| `actions/analytics/action.ts` | → `analytics.view` |
| `actions/business/action.ts`, `actions/appearance/action.ts`, `actions/email/action.ts`, `actions/bills/action.ts` | → `settings.manage` (`saveTimeZone`: returns silently without it) |
| `actions/payments/action.ts`, `actions/plan/action.ts` | owner |
| `app/api/bookings` GET → `bookings.view`; `app/api/bookings/[bookingId]` PATCH → `bookings.manage`; `app/api/table-status*` → `floor.seat` (GET: `floor.view`); `app/api/tables` POST → `floor.layout`; `app/print/[restaurantId]/tables` → `floor.layout` |
| Pages | `layout.tsx` → `requireAccess(id)` (any member); each page → `requireAccess(id, PAGE_PERMISSION[href])`, including the pages that had none: `orders`, `bookings`, `kitchen`, `notifications`, `reviews`, `pos`, home `page.tsx`. Home without `analytics.view` redirects to `firstAllowedPath`; `"none"` shows a "No access yet — ask the owner" card. |

- [ ] **Step 1: Guard test** — `lib/team/guard.test.mts` scans `actions/**/*.ts` and `app/api/**/route.ts`: every exported async function that calls `prismadb` must call `assertCan(`, `can(`, `requireAccess(`, `isOwner(` or `requireOwner(` before its first `prismadb.` write; `isOwner(`/`requireOwner(` may appear only in `actions/payments`, `actions/plan`, `lib/auth`. Public routes (in `middleware.ts` publicRoutes) and `actions/admin` are exempt.
- [ ] **Step 2:** Run — Expected: FAIL listing the files above.
- [ ] **Step 3:** Swap each check per the table. Record-id actions keep loading the record first and pass `record.businessId`.
- [ ] **Step 4:** Run guard + full loop — PASS; `tsc` clean.

### Task 5: Sidebar, landing and live feed by permission

**Files:** `components/dashboard/team/AccessProvider.tsx` (create: context `{ name, role, kind, permissions }` + `useAccess()`), `app/(dashboard)/[restaurantId]/(routes)/layout.tsx`, `components/dashboard/NavigationSidebar.tsx`, `components/dashboard/Navbar.tsx`, `app/(root)/layout.tsx`, `services/business.service.ts`.

- [ ] Layout wraps children in `AccessProvider`; renders `LiveFeedProvider` only with `orders.view` and `TimeZoneSync` only with `settings.manage`.
- [ ] Sidebar hides items whose `PAGE_PERMISSION` the person lacks and empty groups; "Users & teams" loses `soon`, points to `settings/team`, shown with `team.manage`.
- [ ] Navbar's "Owner" label becomes the person's name and role ("Asha · Floor staff").
- [ ] Table panel hides layout editing and Take order / Generate bill / Mark served buttons the person can't use (`floor.layout`, `orders.take`, `bills.pay`, `orders.status`); Orders list hides cancel without `orders.cancel`.
- [ ] `app/(root)/layout.tsx`: owner → own restaurant (unchanged); else first ACTIVE `StaffMember` for `userId` → `/${businessId}/${firstAllowedPath}`; else the register card. Add `getStaffHome(userId)` to `business.service.ts`.
- [ ] Checks: tsc, lint, full loop.

### Task 6: Team service and actions

**Files:** `lib/team/rules.ts` + `lib/team/rules.test.mts` (pure), `services/team.service.ts`, `actions/team/action.ts`.

**Interfaces — Produces:**
```ts
// lib/team/rules.ts
export function normalEmail(s: string): string;                      // trim + lower-case
export function matchInviteEmail(invite: string, clerkEmails: { emailAddress: string; verified: boolean }[]): boolean;
export function canManageMember(actor: Access, target: { role: string; isOwner: boolean } | null, newRole?: string): boolean;
export function canInvite(count: number, pro: boolean): { ok: true } | { ok: false; message: string };
export function newInviteToken(): { token: string; hash: string; expires: Date };  // 32 random bytes hex, sha256, +7 days
export function hashToken(token: string): string;
// actions/team/action.ts — all require team.manage except joinTeam
getTeam(businessId) → { owner: {name,email}, members: MemberRow[], roles: RoleRow[], pro, limit, used }
inviteMember(businessId, { email, role, customRoleId? }) → { ok } | { ok:false, message }
resendInvite(businessId, memberId), setMemberRole(businessId, memberId, role, customRoleId?),
setMemberStatus(businessId, memberId, "ACTIVE" | "DISABLED"), removeMember(businessId, memberId)
saveRole(businessId, id | null, { name, basedOn, permissions }) /* Pro only */, deleteRole(businessId, id)
joinTeam(token) → { ok:true, businessId, path } | { ok:false, message }
```
- [ ] **Step 1: Tests** — `matchInviteEmail(" Asha@X.com ", [{emailAddress:"asha@x.com",verified:true}])` true; same but `verified:false` → false. `canManageMember`: admin can't target `admin` or the owner or give `newRole:"admin"`; owner can do all; manager without `team.manage` can't. `canInvite(2,false)` → not ok with "Free includes 2 staff. Upgrade to Pro to add more."; `canInvite(2,true)` ok. `newInviteToken().hash === hashToken(token)`, expiry 7 days out.
- [ ] **Step 2:** Run — FAIL. **Step 3:** Implement rules, then service + actions (invite upserts by `[businessId,email]`, refuses the owner's own email and existing ACTIVE members; `deleteRole` refuses while members use it; `joinTeam` reads `currentUser()`, matches email, checks hash + expiry + status INVITED, sets `userId`, `name` (first + last name or email), `status ACTIVE`, `joinedAt`, clears the hash). **Step 4:** Run — PASS; full loop.

### Task 7: Invite email and join page

**Files:** `lib/email/templates.ts` (add kind `"staff-invite"`, data `{ restaurant, roleName, link, inviterName }`), `lib/email/templates.test.mts` (add a case), `services/email.service.ts` (`sendStaffInvite(businessId, to, data)` via `sendViaProvider`, `fromFor`), `app/join/[token]/page.tsx`, `middleware.ts` (nothing: `/join` stays signed-in only so Clerk sends people to sign-in first, with `redirect_url` back).

- [ ] **Test first:** `renderEmail("staff-invite", brand, data)` text contains the restaurant name, role name and link; subject `"Join <restaurant> on Restura"`. Run — FAIL; implement — PASS.
- [ ] Join page (server): signed out → Clerk sign-in with `redirect_url=/join/<token>`; calls `joinTeam`; success → redirect to `/${businessId}/${path}`; failure → a card with the message ("This invite was sent to a***@x.com. Sign in with that email." / "This invite has expired. Ask for a new one.") and a sign-out link.
- [ ] When `emailConfigured()` is false, `inviteMember` still creates the invite and returns the link so the owner can copy it (shown in the UI).

### Task 8: Team page

**Files:** `app/(dashboard)/[restaurantId]/(routes)/settings/team/page.tsx` (`requireAccess(id, "team.manage")`), `components/dashboard/team/TeamView.tsx`, `components/dashboard/team/InviteDialog.tsx`, `components/dashboard/team/RoleEditor.tsx`; add a "Team" card/link in `settings/page.tsx`.

- [ ] Users tab: owner row first ("Owner", no actions); member rows with name/email, role select, status chip, last seen ("Active 5 min ago"), menu: Resend invite / Copy invite link / Disable / Enable / Remove (confirm). Header "N of 2 staff" on Free with Invite locked + upgrade link at the limit.
- [ ] Roles tab: built-in role cards with their permission checklist read-only and **Duplicate**; custom roles editable (name, grouped checkboxes from `PERMISSION_GROUPS`), Delete disabled with a reason while in use. On Free: Duplicate shows the Pro prompt.
- [ ] Follow the Settings pages' existing style; checks: tsc, lint.

### Task 9: Who did it, in the activity log

**Files:** `services/activity.service.ts`, `lib/activity/text.ts` + its test, `components/dashboard/floor/ActivityLog.tsx`.

- [ ] **Test first:** `present(row)` returns `who: row.actorName ?? null`; a row with `actorName: "Asha"` → `who: "Asha"`. FAIL → implement → PASS.
- [ ] `logActivity` sets `actorName` from `getAccess(e.businessId)` inside a try/catch (null when there's no request, e.g. webhooks or automatic rules; automatic callers pass `actor: null` explicitly).
- [ ] Feed rows show "· Asha" after the time; See all search also matches `actorName`.

### Task 10: Search shows only what the person may see

**Files:** `actions/search/action.ts`, `lib/team/permissions.ts` (add `SEARCH_SECTION_PERMISSION`), test in `permissions.test.mts`.

- [ ] **Test first:** `searchSections(["kitchen.view","orders.view"])` → `["orders"]` only (no customers, menu, bookings). FAIL → implement → PASS.
- [ ] `searchDashboard` skips sections not in `searchSections(access.permissions)`.

### Task 11: End-to-end check in the browser

- [ ] In the e2e copy (`~/restura-e2e/rc`), extend the `ZZ_OWNER` bypass into `getAccess` with `ZZ_AS=<memberId>` to act as a staff member.
- [ ] Throwaway "Zz Team Test" restaurant with a Floor staff and a Kitchen member. Check: Kitchen member's sidebar shows Orders, Notifications, Kitchen only, lands on Kitchen, `/table-status` is a 404, calling `saveLayout` fails; Floor staff can seat and take payment, has no layout editing; Free plan blocks a 3rd invite; the Team page invites, changes role, disables (the disabled member's next action fails); log lines show the name.
- [ ] Clean up: stop the server by its task id, delete Zz data (staff members and roles cascade with the business), `rm -rf ~/restura-e2e`.

## Final checks

- `npx tsc --noEmit`, `npx next lint` on changed files, full test loop — all clean.
- Grep: `grep -rn "isOwner(\|requireOwner(" actions app` lists only payments, plan, and settings/plan + settings/payments pages.
