# Menu Import Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** An owner uploads photos or a PDF of their printed menu, reviews the dishes the AI read, and saves them all at once. Free restaurants get one import; Pro restaurants get a monthly allowance.

**Architecture:**
- **Pure logic, tested with `node --test`:**
  - the allowance rule;
  - the answer schema and its tidy-up into review rows;
  - the server-side re-check before saving.
- **One adapter calls OpenAI:** `lib/ai/provider.ts` calls the OpenAI Responses API with a strict JSON schema, so the provider can change later without touching anything else.
- **The flow:** an API route reads the menu and returns drafts. A server action saves the ticked drafts in one transaction and records usage in a new `AiUsage` table.

**Tech Stack:** Next 14 App Router, Prisma 5 (Postgres, `db push`), Clerk, Zod 3, the `openai` npm SDK (new), shadcn/Tailwind, `node --test` for pure `.mts` tests.

**Spec:** `docs/superpowers/specs/2026-12-18-menu-import-design.md` (with the provider note at its top), and `docs/superpowers/specs/2026-12-18-ai-features-design.md`.

## Global Constraints

- **Imports:** `@restura/` in app code. Pure files under `lib/` that are run by `node --test` import their neighbours relatively with `.ts` (for example `./options.ts`), as `lib/menu/dish.ts` does.
- **Settings:** `OPENAI_API_KEY` comes from the environment; when it's missing the feature is hidden (`aiEnabled()` returns false). The model is `process.env.OPENAI_MODEL || "gpt-6-luna"`: OpenAI's cheapest current model (image input, Structured Outputs, Responses API; $0.10 / $0.50 per 1M tokens; checked 2026-12-18). Defined once as `AI_MODEL` in `lib/ai/provider.ts`. Never send the key to the browser.
- **Permission:** every entry point checks `menu.manage` via `assertCan` / `allowed` from `@restura/lib/auth/access`.
- **Allowance:**
  - Free: 1 saved import ever (feature `menu-import-free`);
  - Pro and Pro grace: 200 AI actions a month, and one import counts 5;
  - a read that fails or isn't saved never uses the free import.
- **Limits:** at most 10 images or 1 PDF; at most 150 dishes saved per import; at most 10 option groups per dish (from `cleanGroups`).
- **File URLs:** accepted only from `https://res.cloudinary.com/${NEXT_PUBLIC_CLOUD_NAME}/`. Photos are sent through the delivery URL with `f_jpg,w_2000,c_limit` inserted after `/upload/`.
- **Copy (from the spec):**
  - "Reading your menu… usually under a minute";
  - "We couldn't find a menu in these files. Try a clearer photo, taken straight on, in good light.";
  - "Reading took too long. Please try again.";
  - "Your free import is used. Pro includes imports every month.";
  - "You've used this month's AI allowance. It resets on {date}."
- **Style:** controls `rounded-full`, boxes `rounded-2xl`, and busy buttons use `<Busy>`. Don't run prettier.
- **Database:** the user confirms every `db push`. The database is shared with production.
- **Git:** the user commits themselves. These tasks have no commit steps; stop at the end of each task for review.

## Review Focus

1. **A menu with no prices or with "market price":** those rows come back with `price: null`, are flagged, and saving is blocked until they're fixed or unticked. The model must not guess a price.
2. **A forged save request:** a browser can send any drafts. `importDishes` must re-check everything:
   - the titles and prices;
   - the option groups (`cleanGroups`);
   - at most 150 dishes;
   - the restaurant's own categories only;
   - the allowance, again, inside the transaction.
3. **Two saves at once on Free:** both could pass the free-import check. The free import is claimed inside the save transaction, and the second save must fail.
4. **An option group the model got wrong** (for example min 1, max 3 but only 2 choices): `cleanGroups` rejects it. The row keeps the dish but drops that group and shows "Options dropped: check in the dish editor", instead of failing the whole import.
5. **Very long menus and slow reads:** the route has `maxDuration = 120` and a 90-second cancel on the AI call. Over 150 dishes, the rows past 150 come back unticked with a note.

---

### Task 1: The allowance rule

**Files:**
- Create: `lib/ai/allowance.ts`
- Test: `lib/ai/allowance.test.mts`

**Interfaces:**
- Produces:
  - `export const AI_MONTHLY = 200;`
  - `export const COST: Record<AiFeature, number> = { "menu-import": 5 };`
  - `export type AiFeature = "menu-import";`
  - `export function canUseAi(x: { tier: "FREE" | "PRO" | "PRO_GRACE"; feature: AiFeature; usedThisMonth: number; freeImportUsed: boolean }): { ok: true; free: boolean } | { ok: false; reason: "free-used" | "pro-only" | "monthly-cap" }`
  - `export function nextReset(now: Date): Date` (the first day of next month, UTC).

- [ ] **Step 1: Write the failing tests**

```ts
test("free restaurant gets one menu import", () => {
  assert.deepEqual(canUseAi({ tier: "FREE", feature: "menu-import", usedThisMonth: 0, freeImportUsed: false }), { ok: true, free: true });
});
test("free import already used points to Pro", () => {
  assert.deepEqual(canUseAi({ tier: "FREE", feature: "menu-import", usedThisMonth: 0, freeImportUsed: true }), { ok: false, reason: "free-used" });
});
test("pro under the cap can import; an import costs 5", () => {
  assert.deepEqual(canUseAi({ tier: "PRO", feature: "menu-import", usedThisMonth: 195, freeImportUsed: true }), { ok: true, free: false });
  assert.deepEqual(canUseAi({ tier: "PRO", feature: "menu-import", usedThisMonth: 196, freeImportUsed: true }), { ok: false, reason: "monthly-cap" });
});
test("grace-period pro counts as pro", () => {
  assert.equal(canUseAi({ tier: "PRO_GRACE", feature: "menu-import", usedThisMonth: 0, freeImportUsed: true }).ok, true);
});
test("allowance resets on the 1st of next month", () => {
  assert.equal(nextReset(new Date("2026-12-18T10:00:00Z")).toISOString(), "2027-01-01T00:00:00.000Z");
});
```

- [ ] **Step 2:** Run `node --test lib/ai/allowance.test.mts`. Expected: it fails because the module can't be found.
- [ ] **Step 3:** Write `lib/ai/allowance.ts` so the tests pass. It must be pure, with no imports.
- [ ] **Step 4:** Run the tests again. Expected: 5 pass.

### Task 2: The answer schema and the review rows

**Files:**
- Create: `lib/menu/import.ts`
- Test: `lib/menu/import.test.mts`

**Interfaces:**
- Consumes:
  - `cleanDish` from `./dish.ts`;
  - `cleanGroups` and `OptionGroup` from `./options.ts`.
- Produces:
  - `export const MENU_JSON_SCHEMA`: a strict JSON Schema object (every property required, `additionalProperties: false`, `price` typed `["number","null"]`) for the provider;
  - `export type MenuAnswer = { categories: { name: string; dishes: { title: string; description: string; price: number | null; options: { name: string; min: number; max: number; choices: { name: string; price: number }[] }[] }[] }[]; notes: string[] }`;
  - `export function parseAnswer(raw: unknown): MenuAnswer | null`: shape-checks with Zod, and returns null when it doesn't fit or holds no dishes;
  - `export type DraftDish = { key: string; title: string; description: string; price: string; options: OptionGroup[]; ticked: boolean; flags: ("no-price" | "duplicate" | "options-dropped" | "over-limit")[] }`;
  - `export type DraftCategory = { name: string; existingId: string | null; dishes: DraftDish[] }`;
  - `export function toDrafts(a: MenuAnswer, existing: { categories: { id: string; title: string }[]; dishTitles: string[] }, makeId: () => string): { categories: DraftCategory[]; notes: string[] }`;
  - `export function checkImport(drafts: DraftCategory[], ownCategoryIds: Set<string>): { ok: true; categories: { existingId: string | null; name: string; dishes: { dish: DishInput; options: OptionGroup[] }[] }[]; count: number } | { ok: false; message: string }`. Only ticked dishes go through; it re-runs `cleanDish` and `cleanGroups`, drops unknown `existingId`s to `null`, and rejects over 150 dishes or zero.

- [ ] **Step 1: Write the failing tests**

```ts
const ids = () => { let n = 0; return () => `id${++n}`; };
const answer = (dishes: any[], name = "mains") => ({ categories: [{ name, dishes }], notes: [] });
const dish = (o: any = {}) => ({ title: "Lamb Curry", description: "Slow cooked", price: 24, options: [], ...o });

test("matches an existing category ignoring case", () => {
  const r = toDrafts(answer([dish()]), { categories: [{ id: "c1", title: "Mains" }], dishTitles: [] }, ids());
  assert.equal(r.categories[0].existingId, "c1");
});
test("a missing price is flagged and left empty", () => {
  const d = toDrafts(answer([dish({ price: null })]), { categories: [], dishTitles: [] }, ids()).categories[0].dishes[0];
  assert.deepEqual([d.price, d.flags], ["", ["no-price"]]);
});
test("a dish already on the menu is unticked", () => {
  const d = toDrafts(answer([dish()]), { categories: [], dishTitles: ["lamb curry"] }, ids()).categories[0].dishes[0];
  assert.deepEqual([d.ticked, d.flags], [false, ["duplicate"]]);
});
test("valid option groups get ids; broken ones are dropped and flagged", () => {
  const ok = { name: "Size", min: 1, max: 1, choices: [{ name: "Regular", price: 0 }, { name: "Large", price: 4 }] };
  const bad = { name: "Extras", min: 1, max: 3, choices: [{ name: "Raita", price: 2 }] };
  const d = toDrafts(answer([dish({ options: [ok, bad] })]), { categories: [], dishTitles: [] }, ids()).categories[0].dishes[0];
  assert.equal(d.options.length, 1);
  assert.ok(d.options[0].id && d.options[0].choices.every((c) => c.id));
  assert.deepEqual(d.flags, ["options-dropped"]);
});
test("dishes past 150 come back unticked", () => {
  const many = Array.from({ length: 152 }, (_, i) => dish({ title: `Dish ${i}` }));
  const all = toDrafts(answer(many), { categories: [], dishTitles: [] }, ids()).categories[0].dishes;
  assert.deepEqual([all[149].ticked, all[150].ticked, all[150].flags], [true, false, ["over-limit"]]);
});
test("parseAnswer rejects junk and empty menus", () => {
  assert.equal(parseAnswer({ nope: 1 }), null);
  assert.equal(parseAnswer({ categories: [], notes: [] }), null);
});
test("checkImport re-checks what the browser sent", () => {
  const drafts = [{ name: "Mains", existingId: "not-mine", dishes: [{ key: "k", title: " Lamb ", description: "", price: "abc", options: [], ticked: true, flags: [] }] }];
  assert.equal(checkImport(drafts as any, new Set(["c1"])).ok, false); // bad price
  drafts[0].dishes[0].price = "24";
  const r = checkImport(drafts as any, new Set(["c1"]));
  assert.ok(r.ok && r.categories[0].existingId === null && r.categories[0].dishes[0].dish.title === "Lamb");
});
test("checkImport refuses nothing ticked and over 150", () => {
  assert.equal(checkImport([], new Set()).ok, false);
});
```

- [ ] **Step 2:** Run `node --test lib/menu/import.test.mts`. Expected: it fails because the module can't be found.
- [ ] **Step 3:** Write `lib/menu/import.ts`. Notes for the body:
  - a category name is trimmed and given an initial capital, at most 40 characters;
  - the price is stored as a string the way `cleanDish` produces it, and is `""` when null;
  - a group is cleaned by giving it and its choices ids from `makeId`, then running each group through `cleanGroups([g])` on its own, so one bad group doesn't sink the others.
- [ ] **Step 4:** Run the tests again. Expected: all pass. Then run the full loop (`for f in $(find lib -name "*.test.mts"); do node --test $f …`). Expected: no failures.

### Task 3: The `AiUsage` table and usage helpers

**Files:**
- Modify: `prisma/schema.prisma` (add `model AiUsage` as in the spec, plus `aiUsage AiUsage[]` on `Business`; the cost column is `costMicros Int @default(0)`)
- Create: `lib/ai/usage.ts`, `lib/ai/cost.ts`

**Interfaces:**
- Produces:
  - `export function costMicros(model: string, inputTokens: number, outputTokens: number): number`, in `lib/ai/cost.ts`. It uses a `PRICES` table in dollars per million tokens, starting with `{ "gpt-6-luna": { in: 0.10, out: 0.50 } }`, and returns 0 for an unknown model;
  - `export async function logAiUsage(db: Prisma.TransactionClient | PrismaClient, row: { businessId: string; feature: string; inputTokens: number; outputTokens: number; model: string }): Promise<void>`;
  - `export async function aiStanding(businessId: string, now: Date): Promise<{ usedThisMonth: number; freeImportUsed: boolean }>`, where `usedThisMonth` is the sum of `COST[feature]` over this month's saved rows with feature `menu-import`.

- [ ] **Step 1:** Edit the schema. Run `npx prisma format`, then `npx prisma validate`. Expected: valid.
- [ ] **Step 2: STOP and ask the user** to approve `npx prisma db push`. It adds the table `ai_usage` and nothing else. After approval, run it, then `npx prisma generate`. Expected: "Your database is now in sync".
- [ ] **Step 3:** Write `lib/ai/cost.ts` and `lib/ai/usage.ts`. Run `npx tsc --noEmit` and ignore `.next/types`. Expected: clean.

### Task 4: The OpenAI adapter

**Files:**
- Modify: `package.json` (run `npx yarn add openai`, or whichever command the lockfile in use needs)
- Create: `lib/ai/provider.ts`, plus `scripts/try-menu-import.ts`, a throwaway that the user may delete

**Interfaces:**
- Consumes: `MENU_JSON_SCHEMA` and `parseAnswer` (Task 2).
- Produces:
  - `export const AI_MODEL = process.env.OPENAI_MODEL || "gpt-6-luna";`
  - `export function aiEnabled(): boolean` (true when `OPENAI_API_KEY` is set);
  - `export type MenuFile = { url: string; kind: "image" | "pdf" }`;
  - `export async function readMenu(files: MenuFile[], signal: AbortSignal): Promise<{ ok: true; answer: MenuAnswer; usage: { model: string; inputTokens: number; outputTokens: number } } | { ok: false; reason: "unreadable" | "timeout" | "failed"; usage: { model: string; inputTokens: number; outputTokens: number } | null }>`.

- [ ] **Step 1: Check the SDK before writing.** Read the installed `node_modules/openai/README.md` for the Responses API:
  - image input `{ type: "input_image", image_url }`;
  - PDF input `{ type: "input_file", file_url }`;
  - structured output `text: { format: { type: "json_schema", name, schema, strict: true } }`;
  - `response.output_text`, `response.usage.input_tokens` / `output_tokens`, refusal items;
  - the `signal` option.

  Write down any name that differs, and use what the installed version documents.
- [ ] **Step 2:** Write `readMenu`. Notes:
  - **Message:** one user message, holding the files and then the prompt from the spec: "Read this restaurant menu… Don't invent dishes or descriptions. Leave the price empty (null) if you can't read it; use null for 'market price'." Add one line: "Return option groups only when the menu shows choices with prices or sizes."
  - **Outcomes:** a refusal, empty output, or `parseAnswer` returning null gives `unreadable`. An abort gives `timeout`. Any other error gives `failed`. Usage is returned whenever the API reported it.
- [ ] **Step 3:** Try it on real menus. Run `npx tsx scripts/try-menu-import.ts <cloudinary-url> [...]`; the script prints the dish count, the first 5 dishes and the token usage. Expected: on a clear menu photo the dishes and prices are right. If PDF by URL isn't accepted, switch that branch to `input_file` with base64 `file_data` and note it. Show the user the result before going on.

### Task 5: The read route

**Files:**
- Create: `app/api/ai/menu-import/route.ts`, `lib/ai/files.ts`

**Interfaces:**
- Consumes:
  - `readMenu` and `aiEnabled` (Task 4);
  - `toDrafts` (Task 2);
  - `canUseAi` and `nextReset` (Task 1);
  - `aiStanding` and `logAiUsage` (Task 3);
  - `assertCan`, plus `planOf` from `@restura/lib/plans/features`.
- Produces:
  - `export function cleanFiles(files: unknown, cloud: string): MenuFile[] | null`, in `lib/ai/files.ts` and pure. It accepts only our Cloudinary host, at most 10 images or exactly 1 PDF, and rewrites image URLs to `f_jpg,w_2000,c_limit`;
  - `POST /api/ai/menu-import` with body `{ businessId, files }`. It returns `200 { categories, notes }`, or `{ error }` with status 400, 402 (allowance; message from the Global Constraints copy), 404 (feature off), 422 (unreadable) or 504 (timeout).

- [ ] **Step 1: Failing tests** in `lib/ai/files.test.mts`:
  - a foreign host is rejected;
  - 11 images are rejected;
  - 1 PDF plus 1 image is rejected;
  - an image URL is rewritten to `/upload/f_jpg,w_2000,c_limit/…`;
  - a PDF is passed through.
- [ ] **Step 2:** Run `node --test lib/ai/files.test.mts`. Expected: fail. Write `cleanFiles` until they pass.
- [ ] **Step 3:** Write the route, with `export const maxDuration = 120;`. The order matters:
  1. auth, then `assertCan(..., "menu.manage")`;
  2. `aiEnabled`;
  3. allowance;
  4. `cleanFiles`;
  5. `readMenu` with `AbortSignal.timeout(90_000)`;
  6. log usage under feature `menu-import-read` (not counted toward the allowance);
  7. `toDrafts` with this restaurant's categories and dish titles.

  The route is not added to `publicRoutes` in `middleware.ts`.
- [ ] **Step 4:** Run `npx tsc --noEmit` and `npx next lint`. Expected: no new errors (21 warnings is the baseline).

### Task 6: Saving the import

**Files:**
- Create: `actions/menu/import.ts`

**Interfaces:**
- Consumes: `checkImport` (Task 2), `canUseAi` / `aiStanding` / `logAiUsage` (Tasks 1 and 3), `createSlug` from `@restura/lib/utils/slugify`.
- Produces:
  - `"use server"; export async function importDishes(businessId: string, drafts: DraftCategory[]): Promise<{ ok: true; count: number } | { ok: false; message: string }>`;
  - `export async function menuImportStatus(businessId: string): Promise<{ enabled: boolean; free: boolean; allowed: boolean; message: string | null }>`, for the button and its badge.

- [ ] **Step 1:** Write `importDishes`:
  1. `assertCan(businessId, "menu.manage")`;
  2. `checkImport` against this restaurant's category ids;
  3. then one `prismadb.$transaction(async (tx) => …, { timeout: 15_000 })` that:
     - takes the restaurant lock (`SELECT pg_advisory_xact_lock(hashtext(${businessId + ":ai"}))`), re-reads the standing and re-runs `canUseAi`, failing with its message if refused;
     - creates each new category (`title: name, description: "", slug: createSlug(name), businessId`);
     - creates each dish (`title`, `description`, `price`, `slug: createSlug(title)`, `options: groups.length ? groups : Prisma.DbNull`, `businessId`, `categories: { connect: [{ id }] }`);
     - writes the usage row with feature `menu-import-free` when free, else `menu-import`, with 0 tokens.

  It returns the count.
- [ ] **Step 2:** Write `menuImportStatus`, which returns `enabled: false` when `aiEnabled()` is false or the caller lacks `menu.manage`.
- [ ] **Step 3:** Run `npx tsc --noEmit`. Expected: clean.

### Task 7: The screens

**Files:**
- Create:
  - `components/dashboard/menu/import/ImportDialog.tsx`: the file picker, the upload with `uploadImageToCloudinary` and progress, the "Read my menu" call, and its errors;
  - `components/dashboard/menu/import/ImportReview.tsx`: the review list and the save;
  - `components/dashboard/menu/import/ImportButton.tsx`: it calls `menuImportStatus` and shows the "1 free import" badge on Free. When the import isn't allowed, it opens the existing Pro upgrade prompt (find it with `grep -rn "Upgrade" components/dashboard/plan`).
- Modify: `components/dashboard/menu/MenuPageClient.tsx`, adding `<ImportButton>` beside the existing add button and in the empty state.

**Interfaces:**
- Consumes: the route (Task 5), plus `importDishes` and `menuImportStatus` (Task 6).

- [ ] **Step 1:** Build the dialog:
  - `accept="image/jpeg,image/png,image/webp,image/heic,application/pdf"`;
  - more than 10 images, or a PDF mixed with images, shows an inline error before anything uploads.
- [ ] **Step 2:** Build the review:
  - categories as sections with an editable name and a "goes into your {existing}" note;
  - each dish a row with a checkbox and editable title, price (red border and "Add a price" when empty and ticked) and description;
  - options shown as a summary line with a ✕ to drop them;
  - flags shown as small badges: "Already on your menu" and "Options dropped: check in the dish editor";
  - notes in a box at the top;
  - a sticky bottom bar with `Add {n} dishes`, disabled while any ticked row has no price, and `<Busy>Adding…</Busy>` while saving;
  - on success: the toast "{n} dishes added", then close and `router.refresh()`;
  - on phone width the rows stack.
- [ ] **Step 3: Browser check** (dev server; ask the user first which restaurant to use, or use a throwaway "Zz" restaurant that is deleted afterwards):
  - Free: import, save, and confirm the badge disappears and a second import shows the upgrade prompt;
  - Pro: import works;
  - a blurry photo shows the "couldn't find a menu" message and doesn't use the free import;
  - the review screen at 1280px and 390px.

### Task 8: Plan page and admin

**Files:**
- Modify:
  - `lib/plans/features.ts`: a `FEATURES` entry `{ id: "aiMenuImport", name: "Menu import", pitch: "Photograph your menu and we'll type it in.", perks: ["Photos or PDF, up to 10 pages", "Check everything before it's added", "One free import on every plan"] }`;
  - `actions/admin/action.ts` and `app/admin/page.tsx`: an "AI this month" column with the sum of `costMicros`, shown as $0.00.

- [ ] **Step 1:** Make the edits. Run `npx tsc --noEmit`, `npx next lint` and the full test loop. Expected: clean, with 21 warnings and 0 failures.
- [ ] **Step 2:** Check that `/admin` shows the column. Stop for the user's review.

## Final verification

- `npx tsc --noEmit` is clean (ignore `.next/types`).
- `npx next lint` has 21 warnings or fewer.
- The full `node --test` loop has 0 failures.
- `npx next build` succeeds.
- 3 real menus (clear photo, PDF, blurry photo) give the expected results, and the accuracy notes are reported to the user.
- Any "Zz" test data is deleted.
