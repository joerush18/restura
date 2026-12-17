# AI features: design overview

Date: 2026-12-18 · Status: decisions taken (below) · Nothing is built yet.

## Decided 2026-12-18

- **Provider:** you have an OpenAI key only, so the first build uses OpenAI's small model behind a one-file adapter (`lib/ai/provider.ts`). Claude Haiku 5.5 remains a drop-in option.

- **Model:** the small model, `claude-haiku-5-5` ($0.10 / $0.50 per million tokens, about 40 times cheaper than Opus). No Opus. If menu reading turns out too weak on real menus, the fallback is Sonnet 5.5 for that one feature, but only after a measured test and your OK.
- **Free gets a taste:** one menu import per restaurant, ever. Everything else is Pro.
- **Review replies** show under the review on the storefront.
- **Schema changes:** approved in principle; each is still confirmed before `db push`.
- **Guest chat** becomes a chat that also *orders*: see feature 7.

## Why now

The non-AI roadmap is finished: menu, ordering, kitchen, floor plan and bills, bookings, deals and club, plans, emails and staff roles. AI is the next Pro selling point. It should save owners time on the jobs they put off: typing in the menu, answering reviews, and reading numbers. It must never put something in front of guests that the owner hasn't seen.

## Rules every AI feature follows

1. **Draft, then review.** AI output is a draft the owner edits or accepts. Nothing goes to guests or into the menu unreviewed. The one exception is the guest assistant (feature 7), which comes last and is fenced in.
2. **Pro only.** Each feature is a new entry in `FEATURES` (`lib/plans/features.ts`) and is gated with the existing `can()`. Free owners see the feature with the usual upgrade prompt.
3. **Owner and staff permissions.** Each feature checks the matching staff permission (`assertCan`). For example, a menu import needs `menu.edit`, and review replies need the reviews permission.
4. **Server only.** All calls go through server actions or API routes. The key never reaches the browser.
5. **Monthly cap per restaurant.** Every call is logged, and each restaurant gets a monthly allowance (proposed: 200 AI actions; a menu import counts as 5). When the cap is reached, the owner gets a clear message, never a silent failure.
6. **Fails safely.** If the AI service is down, slow, or refuses, the screen says so and the manual way still works. Nothing is half-saved.

## Shared basis (built once, with the first feature)

| Piece | Choice |
|---|---|
| SDK | `@anthropic-ai/sdk` (new dependency) |
| Model | `claude-haiku-5-5` for everything ($0.10 / $0.50 per million tokens). The costs below were worked out for Opus; on Haiku each is about 40 times lower (a menu import is under 1 cent). |
| Output | Structured outputs (a JSON schema checked by the API) for anything saved: menus, translations, deals. Plain text for the briefing and replies. |
| Effort | Set per feature: `low` for short text and chat, `medium` (the Haiku 5.5 default) for the briefing and the menu import. |
| Refusals | Check `stop_reason` before reading the reply. Haiku 5.5 has no server-side fallback, so a refusal shows "Couldn't do that one" and the manual way. |
| Helper | `lib/ai/client.ts`: one `askClaude()` wrapper that checks the plan, permission and cap, calls the API, logs usage, and returns `{ok, data}` or `{ok:false, message}`. |
| Usage log | **New table `AiUsage`:** id, businessId, feature, inputTokens, outputTokens, costCents, createdAt. **This is a schema change, so `db push` needs your approval.** |
| Key | You add `ANTHROPIC_API_KEY` to `.env` and to Vercel. |
| Timeouts | `vercel.json` gives `app/api/**` 30s. A menu import can take longer: use streaming and give that one route `maxDuration: 120`. |

## The features, in proposed build order

### 1. Menu import from a photo or PDF (onboarding)

- **What the owner sees:**
  - an "Import from a photo" button on the Dishes page and in the first-run checklist;
  - they upload one or more photos or a PDF of their printed menu;
  - after 20–60 seconds a review screen lists the categories found, and under each the dishes with name, description, price and option groups (sizes and extras);
  - every row is editable, and rows can be unticked;
  - **Add N dishes** saves them all at once.
- **Data:** the uploaded files (through the existing Cloudinary upload) and the existing category names, so it reuses them instead of making duplicates. Output is checked against the existing option shape (`lib/menu/options.ts`) and `cleanDish()` (`lib/menu/dish.ts`).
- **Cost:** about $0.15–0.30 per import (3 pages, about 60 dishes).
- **Limits:**
  - at most 10 pages and 150 dishes per import;
  - prices it can't read come back empty and are flagged for the owner;
  - nothing saves until the owner presses Add;
  - saving runs in one transaction.
- **Size:** medium, about 2–3 days. It is the biggest onboarding win: a new restaurant goes from an empty menu to a full one in minutes.

### 2. Review reply drafts

- **What the owner sees:**
  - each review has a **Draft reply** button, which writes a short reply in the restaurant's voice;
  - it thanks the guest, addresses any complaint, and never promises refunds;
  - the owner edits it, then posts it.
- **Data:** the review (rating and comment), the restaurant name, and optionally what the guest ordered.
- **Decision for you:** the `Review` model has no reply field today. A reply needs a `reply` and a `repliedAt` column (another schema change), plus a choice of where it shows: under the review on the storefront, emailed to the guest, or both.
- **Cost:** about $0.02 per draft.
- **Size:** small, about 1 day including the reply field and its display.

### 3. Daily briefing

- **What the owner sees:**
  - a card at the top of the dashboard home with 4–6 plain sentences, for example: *"Yesterday: $1,240 from 46 orders, 18% above a usual Thursday. Tonight: 9 bookings, busiest 7–8pm. The Lamb Curry got two low ratings this week. Rice has been sold out since 2pm."*;
  - optionally the same summary in the morning email (the cron at `/api/cron/emails` already exists).
- **Data:** numbers the app already calculates (`getAnalytics`, today's bookings, reviews, sold-out dishes). The AI only *writes* the sentences, and every number is passed in. It never counts by itself, so it cannot invent figures.
- **Cost:** about $0.03–0.05 per day per restaurant, about $1.50 a month. Each briefing is made once a day and stored, not on every page load.
- **Size:** small to medium, about 1–2 days.

### 4. Dish writer and menu translation

- **Dish writer:**
  - a **Write it for me** button next to a dish's description;
  - it drafts a description from the name and options, plus likely allergens marked *"check before publishing"*.
  - Cost: about $0.01 per dish.
- **Translation:**
  - the owner picks languages, and the whole menu is translated in one go into a review screen;
  - guests get a language switch on the storefront.
  - Needs storage for translations (a JSON column on `Menu` and `Category`, another schema change).
  - Cost: about $0.15–0.25 per language per menu, redone only when dishes change.
- **Size:** writer small (half a day), translation medium (2–3 days).

### 5. Combo and deal suggestions

- **What the owner sees:** on the Deals page, *"Lamb Curry and Garlic Naan were ordered together 41 times this month. Make a combo for $27?"* **Create** pre-fills the existing combo form.
- **Data:** dish pairs counted with plain SQL over `OrderItem`. The AI only names the combo and proposes a price within rules (for example 5–15% off the parts).
- **Cost:** about $0.03 per run, once a week.
- **Size:** small to medium, about 1–2 days.

### 6. "Ask your restaurant" in ⌘K

- **What the owner sees:** they type a question into the ⌘K search, such as *"How many pickups last Friday?"* or *"Who are my top 5 customers this month?"*, and get a short answer with the numbers.
- **How:** tool use with fixed, safe data functions that already exist or are small: orders by day, top dishes, bookings, customers. Never raw SQL. Every function is scoped to the restaurant and checked against the asker's staff permissions, so a kitchen user can't see revenue.
- **Cost:** about $0.05–0.10 per question.
- **Size:** medium, about 3 days. Build after 1–3 prove useful.

### 7. Chat and order: a guest assistant on the storefront

- **What guests see:**
  - an "Ask us" chat on the public page;
  - guests talk to it naturally: *"Something spicy but not too heavy for two?"*, *"Is the curry gluten free?"*, *"What time do you close?"*;
  - it suggests dishes from the real menu, shown as dish cards with photo, price and an **Add** button;
  - it can also add them straight to the basket when the guest says so (*"add two of those, large"*), with options picked;
  - the guest then pays through the normal checkout.
- **How it works:**
  - tool use with a small set of tools: `search_menu`, `get_dish`, `add_to_basket`, `get_hours`, `start_booking`;
  - the tools read the restaurant's own data only, and `add_to_basket` fills the *existing* storefront basket in the browser;
  - prices, options and availability are checked again by the existing server-side pricing at checkout, so the chat can never change a price or sneak in a sold-out dish.
- **Payment rule kept:** the bot never places or pays for an order itself. Pickup and delivery still go through online payment at checkout, and the guest always sees the basket and presses the button.
- **Fences:**
  - it answers only from this restaurant's data, says "please ask the staff" about allergy safety instead of promising, and stays off unrelated topics;
  - it is limited per visitor (for example 30 messages an hour) and per restaurant each month;
  - the owner can switch it off.
- **Cost on the small model:** about $0.002–0.005 per conversation, so 1,000 chats cost about $2–5.
- **Size:** large, about 4–6 days. It can be built right after the menu import, since both need good menu data.

## Not doing

- AI that changes prices, menus or bookings without the owner pressing a button.
- AI-written reviews or fake guest content.
- Training on or sharing one restaurant's data with another.

## Still open

1. The Pro monthly allowance (proposed: 200 owner AI actions, plus 2,000 guest chat messages).
2. Where chat-and-order goes in the order: after the menu import (proposed) or last.
