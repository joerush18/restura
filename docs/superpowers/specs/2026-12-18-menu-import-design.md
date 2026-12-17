# Menu import from a photo or PDF: design

Date: 2026-12-18 · Status: for your approval · Part of `2026-12-18-ai-features-design.md` (feature 1).

## Provider (changed 2026-12-18)

You have an OpenAI API key only, so the first build uses **OpenAI** (the Responses API, structured output with a JSON schema). The model is `gpt-6-luna`, OpenAI's cheapest current model ($0.10 / $0.50 per million tokens, reads images, supports structured output). `OPENAI_MODEL` can override it. All model calls sit in one adapter file, `lib/ai/provider.ts`, so switching to Claude Haiku 5.5 later means changing that one file. The Claude-specific details below (model name, `zodOutputFormat`, `stop_reason`) are replaced by their OpenAI equivalents in the build plan; everything else stands.

## Why

Typing in a menu is the slowest part of signing up. A new owner should be able to photograph their printed menu and have their dishes ready in a few minutes. This is also the first AI feature, so it brings the shared pieces (client, usage log, allowance) that every later feature reuses.

## Goals

- **Speed:** from photo to saved dishes in under 3 minutes for a typical one- or two-page menu.
- **Owner checks first:** the owner sees and can fix everything before it saves. Nothing is saved automatically.
- **Plan access:** Free restaurants get one import, ever; Pro restaurants get it as part of their monthly AI allowance.
- **Low cost:** under 1 cent per import, on the small model.

## Not in scope

- Dish photos: not generated, not cut out of the menu photo.
- Updating or merging with dishes that already exist. An import only *adds*. A dish whose name already exists is unticked by default and marked "already on your menu".
- Reading handwritten specials boards. It may work, but it isn't promised.

## How the owner uses it

1. **Start:** on **Dishes**, a new button **Import from a photo** (with a "1 free import" badge on Free). It also appears in the empty state when the menu has no dishes yet.
2. **Upload:** a dialog to drop or choose files: up to 10 photos (JPG, PNG, WebP or HEIC) **or** one PDF of up to 10 pages. Files upload to Cloudinary with the existing helper (`lib/api.ts`), and a progress bar shows.
3. **Read:** press **Read my menu**. The dialog shows "Reading your menu… usually under a minute", with a Cancel button.
4. **Review:** a full-width screen, grouped by category.
   - Each category heading is editable. When it matches an existing category (ignoring case), it shows "goes into your *Mains*".
   - Each dish is a row with:
     - a checkbox (ticked by default);
     - the name, the price and the description, all editable;
     - its option groups summarised as a line (for example "Size: Regular / Large +$4");
     - a ✕ to drop the options.
   - Rows the AI wasn't sure about are marked:
     - **Price missing:** the price box is red and must be filled or the row unticked;
     - **Already on your menu:** unticked by default.
   - Notes from the AI sit at the top, for example "Page 2 was blurry; check the drinks prices".
5. **Save:** **Add 42 dishes** at the bottom. It is disabled while any ticked row has no price. The dishes save in one go, the owner lands back on Dishes with a "42 dishes added" message, and dish photos can be added later in the normal editor.

What goes wrong, and what the owner sees:

| Problem | Owner sees |
|---|---|
| Free import already used | The button opens the Pro upgrade prompt: "Your free import is used. Pro includes imports every month." |
| Pro allowance used up this month | "You've used this month's AI allowance. It resets on {date}." |
| Unreadable or not a menu | "We couldn't find a menu in these files. Try a clearer photo, taken straight on, in good light." The free import is **not** used up. |
| AI service down or slow (over about 90 seconds) | "Reading took too long. Please try again." The free import is not used up. |
| AI declines (`stop_reason: "refusal"`) | Same message as unreadable. |
| `ANTHROPIC_API_KEY` not set | The button is hidden, so nothing breaks. |

**A free import counts only when dishes are actually saved**, not when the AI is called. Reading the same menu twice to get a better result is free.

## How it is built

### Files

| File | What it does |
|---|---|
| `lib/ai/client.ts` | Creates the Anthropic client from `ANTHROPIC_API_KEY`; `aiEnabled()`. Server only. |
| `lib/ai/allowance.ts` | Pure: `canUseAi({tier, feature, usedThisMonth, freeImportsUsed})` returns `{ok}` or `{ok:false, reason}`. Tested with `node --test`. |
| `lib/ai/usage.ts` | `logAiUsage(businessId, feature, usage)` writes an `AiUsage` row; `usedThisMonth(businessId)`. |
| `lib/menu/import.ts` | Pure: the Zod schema for the AI's answer, and `toDrafts(answer, existingCategories, existingDishTitles)`, which tidies it into review rows. It runs `cleanDish()` and `cleanGroups()`, generates option ids, matches categories and flags missing prices and duplicates. Tested with `node --test`. |
| `app/api/ai/menu-import/route.ts` | POST `{ businessId, files: [{url, kind}] }`. Checks: signed in, `assertCan(businessId, "menu.manage")`, allowance, file URLs from our Cloudinary account only, page and file count. Calls the model and returns the drafts. `maxDuration = 120`. |
| `actions/menu/import.ts` | `importDishes(businessId, drafts)`. Checks everything again (never trusting the browser) and enforces at most 150 dishes. In **one transaction** it creates the missing categories and the dishes, and on Free marks the free import as used (an `AiUsage` row with feature `menu-import-free`). |
| `components/dashboard/menu/import/ImportDialog.tsx`, `ImportReview.tsx` | The upload dialog and the review screen (shadcn; controls rounded-full and boxes rounded-2xl, as everywhere). |
| `lib/plans/features.ts` | New `FEATURES` entry `aiMenuImport` for the Pro page and the upgrade prompt. |

### The AI call

- **Model:** `claude-haiku-5-5`, `output_config: { effort: "medium", format: zodOutputFormat(MenuAnswer) }`. Thinking is left at its default (adaptive).
- **Input:**
  - photos are sent as `image` blocks and the PDF as a `document` block, both by their Cloudinary URL. The model reads JPG, PNG, GIF and WebP only, so photos go through a Cloudinary JPG delivery URL (`f_jpg`, longest side at most 2000px), which also handles iPhone HEIC photos;
  - a short prompt says: "Read this restaurant menu. List every dish under its section with name, description as printed, price as a number, and option groups (sizes, extras) with their extra prices. Leave the price empty if you can't read it. Don't invent dishes or descriptions."
- **Output shape:**
  `{ categories: [{ name, dishes: [{ title, description, price: number | null, options: [{ name, min, max, choices: [{ name, price }] }] }] }], notes: string[] }`
- **Long output:** the request is streamed (`max_tokens` 16,000), so a long menu doesn't hit SDK timeouts. The final JSON is checked against the same Zod schema before `toDrafts`.
- **Checks:** `stop_reason` is checked first. A `refusal` or `max_tokens` stop is treated as "couldn't read".
- **Usage:** every call logs input and output tokens and its cost to `AiUsage`, whatever the result.

### Database change (needs `db push`, to confirm before running)

```prisma
model AiUsage {
  id           String   @id @default(uuid())
  businessId   String
  business     Business @relation(fields: [businessId], references: [id], onDelete: Cascade)
  feature      String   // "menu-import", "menu-import-free", later "review-reply", "briefing", "guest-chat"…
  inputTokens  Int      @default(0)
  outputTokens Int      @default(0)
  costMicros   Int      @default(0) // millionths of a dollar
  createdAt    DateTime @default(now())

  @@index([businessId, createdAt])
  @@map("ai_usage")
}
```

This adds one new table and the matching relation field on `Business`. Existing data is not touched.

### Allowance

- **Free:** one *saved* import, ever (a `menu-import-free` row exists, or not). No other AI features.
- **Pro:** 200 AI actions a month; one menu import counts as 5. Grace-period Pro is treated as Pro.
- **Admin page:** the `/admin` page shows AI cost per restaurant this month, from `AiUsage`, so spend is visible.

## Cost

A 3-page menu is about 6,000 input tokens and up to 10,000 output tokens (including thinking). That works out to about $0.0006 + $0.005, **under 1 cent per import**. Even if every one of 1,000 restaurants imported once a month, it would cost under $10.

## Testing

- **`node --test` (pure):**
  - `toDrafts`:
    - category matching (ignoring case);
    - duplicates unticked;
    - a missing price is flagged;
    - a bad price is rejected;
    - option groups cleaned and given ids;
    - over 150 dishes cut off.
  - `canUseAi`:
    - Free before and after its import;
    - Pro under and over 200;
    - grace-period Pro.
- **Manual or browser checks** with 3 real menus you supply (a clear photo, a two-page PDF, a blurry photo):
  - read accuracy (dishes found and prices right);
  - the time taken;
  - the review screen at desktop and phone width;
  - saving;
  - the free import being used only after saving.
- **First build step:** a quick check that `claude-haiku-5-5` accepts images and PDFs by URL with structured output. If it doesn't, the files are sent as base64 instead.
- **Accuracy bar:** at least 95% of dishes found and prices right on the clear menus. Below that, we compare Sonnet 5.5 on the same menus and you decide.

## Build size

About 2–3 days. The shared pieces (`lib/ai/*` and `AiUsage`) take about half a day of that, and every later AI feature reuses them.

## What you do

- Add `ANTHROPIC_API_KEY` to `.env` and to Vercel.
- Approve the `AiUsage` database push when we get there.
- Send 2–3 real menu photos or PDFs for testing.
