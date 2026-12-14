# ⌘K dashboard search — design (approved 2026-12-15)

## Intent
The navbar search box is decorative and hidden on mobile. Make one search, from
anywhere in the dashboard, that finds orders, bookings, dishes, categories and
pages, and acts on them — fast enough for a busy service ("customer on the phone").

## Goals
- Open with ⌘K / Ctrl+K, clicking the navbar box, or a search icon on mobile.
- Empty state: today's pending orders, Go to (all dashboard pages), Quick actions
  (new dish, new category, today's bookings).
- From 2 characters: up to 5 each of orders (number, name, email, phone),
  bookings (same), dishes (title; price + availability), categories, pages.
  Phone matching ignores spaces/dashes/brackets.
- Selecting a result opens its page filtered to it across all dates (`?q=`).
- Dish results: "Mark sold out / Available" toggles `Menu.isAvailable` in place.
- Owner-only server search; keyboard-only operable (arrows, Enter, Esc).

## Non-goals
AI natural-language questions (later, with the AI work); customers entity;
search history.

## Approaches
1. **cmdk palette + one owner-checked server action (chosen).** Reuses
   `components/ui/command.tsx` (cmdk, installed) and the tables' existing filters
   via `?q=`. Small, consistent.
2. Client-side search over preloaded data: instant, but ships every order and
   customer detail to the browser.
3. Postgres full-text index: better ranking at scale, needs a schema change; not
   justified at one restaurant's volume.

## Left to the builder
Layout and styling (dashboard tokens), debounce timing, how each table reads `?q`.
