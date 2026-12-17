# Staff users and roles — design

Date: 2026-12-17 · Status: approved by the owner in conversation

## Why

Today one Clerk user (the owner, `Business.ownerId`) runs everything. Restaurants need their
team in the dashboard: waiters seat guests and take payment, the kitchen moves tickets, the
front desk handles bookings. Staff must not see the owner's money, settings or menu editing
unless their role allows it, and the activity log must say who did what.

## Decisions (the owner's)

- **Sign-in:** each person signs in with their own email through Clerk. No shared-device PIN for now.
- **Plan:** Team is a Pro feature, but Free restaurants can have up to **2 staff**.
- **Roles:** IAM-style. Five built-in roles, read-only, plus custom roles made by duplicating one
  and editing a grouped permission checklist.
- From earlier: a waiter can seat guests but can't change the floor layout.

## What people see

**Settings → Team** (the sidebar's "Users & teams" entry, no longer "soon"):

- **Users tab:** name, email, role, status (Invited / Active / Disabled), last seen.
  **Invite** (email + role) sends an email with a join link. Change role, disable, re-enable,
  resend invite, remove. The owner is listed first, marked "Owner", and can't be changed or removed.
  Free plan: a "2 of 2 staff" note and the Invite button locked with an upgrade prompt at the limit.
- **Roles tab:** the 5 built-in roles with their permissions shown read-only.
  **Duplicate** creates a custom role; custom roles can be renamed, edited and deleted
  (deleting is refused while someone has that role). Custom roles are Pro only.

**A staff member:**

- Gets the email, opens the link, signs in or signs up with that same email, and lands in the restaurant.
- Sees only the sidebar pages their role allows; pages they can't use return the usual 404.
- Lands on the first page they're allowed (Kitchen staff → Kitchen), not the money dashboard.
- Every server action checks the permission, so a hidden button can't be bypassed.

**Activity log:** each line shows who did it ("Paid cash · Asha"); the owner shows as "Owner";
automatic events show no name.

## Built-in roles

| Permission | Admin | Manager | Floor staff | Receptionist | Kitchen |
|---|---|---|---|---|---|
| orders.view — Orders list, notifications, live feed | ✓ | ✓ | ✓ | ✓ | ✓ |
| orders.take — Take order screen | ✓ | ✓ | ✓ | | |
| orders.status — accept / cooking / ready / served | ✓ | ✓ | ✓ | | ✓ |
| orders.cancel — cancel an order | ✓ | ✓ | | | |
| bills.pay — generate bill, deals at payment, paid cash/card | ✓ | ✓ | ✓ | | |
| floor.view — floor plan, table panel, activity log | ✓ | ✓ | ✓ | ✓ | |
| floor.seat — seat, guests left, ready, move/auto-assign bookings | ✓ | ✓ | ✓ | ✓ | |
| floor.layout — add/move/edit tables, print QR codes | ✓ | ✓ | | | |
| bookings.view | ✓ | ✓ | ✓ | ✓ | |
| bookings.manage — confirm, cancel, edit bookings | ✓ | ✓ | | ✓ | |
| kitchen.view — Kitchen board | ✓ | ✓ | ✓ | | ✓ |
| kitchen.pause — pause / resume online orders | ✓ | ✓ | | | ✓ |
| menu.availability — mark dishes sold out | ✓ | ✓ | | | ✓ |
| menu.manage — dishes, options, categories | ✓ | ✓ | | | |
| deals.manage — deals, combos, club | ✓ | ✓ | | | |
| customers.view — Customers, Reviews | ✓ | ✓ | | | |
| analytics.view — Analytics, dashboard revenue | ✓ | ✓ | | | |
| settings.manage — profile, hours, emails, appearance, alerts, dine-in payment | ✓ | ✓ | | | |
| team.manage — Settings → Team | ✓ | | | | |

**Owner only (not a permission):** Plan & billing, Payments (Stripe), and anything that changes the owner.

## Rules

- A person is a member of a restaurant through a `StaffMember` row (one per restaurant + email).
  Built-in roles live in code; custom roles in a `StaffRole` table (`permissions String[]`).
- Joining: the join link carries a random token (stored hashed). The signed-in Clerk user's
  **verified** email must equal the invite email. Tokens expire after 7 days; resend makes a new one.
- Disabled or removed members lose access on their next request.
- Admins can't give themselves or anyone permissions beyond the role list, can't invite or edit
  Admins unless they are the owner, and can't touch the owner.
- Plan limit: on Free, at most 2 staff (Invited + Active count). If a Pro restaurant drops to Free
  with more, the 2 who joined first keep access and the rest are blocked with "Upgrade to Pro"
  until the owner upgrades or removes people. Custom-role members on Free are treated as their
  role's base built-in role.
- After sign-in, `/` sends the person to their own restaurant, or else to the first restaurant
  they're staff at; owners keep today's behaviour.
- Search (⌘K) only returns sections the person may see.

## Approaches considered

1. **Membership table + permission check in code (chosen).** One `can(member, permission)` rule,
   used by pages, actions, API routes and the sidebar. Fits the app's existing owner check, works
   with Clerk v4 as-is.
2. Clerk Organizations. Clerk would hold members and roles, but v4 org roles are coarse, the app
   would need an org per restaurant, and custom permission sets would still live in our code.
3. Shared device + PIN. Rejected for now by the owner; can be added later on top of option 1.

## Left to the builder

Copy of emails and empty states, exact layout of the Team page (follow Settings' existing style),
the order of permission groups in the checklist.
