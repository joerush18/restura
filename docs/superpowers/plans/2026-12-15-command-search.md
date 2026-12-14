# ⌘K Search Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans. Steps use `- [ ]`.

**Goal:** A ⌘K palette that searches the restaurant's orders, bookings, dishes, categories and pages, and toggles dish availability.
**Architecture:** cmdk dialog in the Navbar → debounced owner-checked server action → results link to `/<id>/<page>?q=<term>`; tables seed their filter from `?q`.
**Tech Stack:** Next 14, cmdk 0.2 (`components/ui/command.tsx`), Prisma, `node --test`.
**Spec:** `docs/superpowers/specs/2026-12-15-command-search-design.md`

## Global Constraints
- Min query length 2; max 5 results per group; owner check before any query; case-insensitive.
- Phone match on digits only; only when the query has ≥ 3 digits.

## Review Focus
- Query of only symbols/spaces ("  -- ") → no server call, no crash.
- Orders with phone stored as "+61 412 345 678" found by typing "412345".
- `?q=` on Orders/Bookings shows matches from any date (date filter "all").
- Toggling availability reflects immediately in the palette and on the website menu.
- Ctrl+K on Windows/Linux; ⌘K doesn't fire while typing in another input? (It should still open — standard behaviour.)

---

### Task 1: Query normalisation (pure)
**Files:** Create `lib/search/query.ts`; Test `lib/search/query.test.mts`
**Produces:** `normalizeQuery(raw: string): { text: string; digits: string | null } | null` — trims, collapses spaces; null if `text.length < 2`; `digits` = digits only when ≥ 3 digits else null.
- [ ] Tests: `"  Mo  mo "` → `{text:"Mo mo", digits:null}`; `"a"` → null; `" -- "` → null; `"0412 345"` → digits `"0412345"`; `"12"` → digits null.
- [ ] Watch fail → implement → pass.

### Task 2: Server actions
**Files:** Create `actions/search/action.ts`
**Consumes:** `normalizeQuery`, `isOwner`.
**Produces:** `searchDashboard(businessId, raw): Promise<SearchResults>` with `SearchResults = { orders: {id, orderNumber, customerName, total, status, createdAt}[]; bookings: {id, bookingNumber, customerName, numberOfGuests, bookingDate, startTime, status}[]; menus: {id, title, price, isAvailable}[]; categories: {id, title}[] }`; `getPendingOrders(businessId)` (today's PENDING, max 5); `setMenuAvailability(businessId, menuId, isAvailable)` (owner + menu belongs to business; revalidate storefront).
- Phone: Prisma can't strip non-digits in `contains`, so match digits via `$queryRaw` `regexp_replace(phone,'\D','','g') LIKE %digits%` returning ids, OR'd with text fields.
- [ ] Verify in scratch copy with owner bypass against real data.

### Task 3: Palette + table `?q`
**Files:** Create `components/dashboard/search/CommandSearch.tsx`; Modify `components/dashboard/Navbar.tsx`, `OrderTable.tsx`, `BookingTable.tsx`, `MenuTable.tsx`, `CategoriesTable.tsx`.
- [ ] Palette per spec; 200 ms debounce; stale responses ignored; mobile icon button.
- [ ] Tables: initial filter from `useSearchParams().get("q")`; Orders/Bookings date filter "all" when q present.
- [ ] tsc + lint; render in scratch: open via Ctrl+K, search "momo", toggle sold out, follow an order result.
