# Website Templates Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ten restaurant website templates (Bistro and Corner free, eight Pro) that owners pick in Settings → Appearance, with a headline, a hero photo and hidden sections, stored so a section builder can follow.

**Architecture:** A pure registry (`lib/storefront/templates.ts`) decides which template, palette and sections a restaurant gets. The storefront layout sets `data-template` (fonts, shapes) and `data-palette` (colours). `page.tsx` loads one `HomeData` object and hands it to `components/restaurant/storefront/templates/<id>/Home.tsx`. Inner pages (order, reserve, track, review, club) stay shared and pick up the template's fonts and colours through CSS variables.

**Tech Stack:** Next 14 App Router, Prisma 5 (`db push`), Tailwind + CSS variables, `next/font/local`, Clerk v4, `node --test` for pure libs.

**Spec:** `docs/superpowers/specs/2026-12-18-storefront-templates-design.md`. Visual reference: the "Restura website templates" canvas (one artboard per template). Each template's look, type, signature move and section order come from its artboard. Templates 6–10 also carry a Hallmark stamp in their artboard CSS naming the theme and signature.

## Global Constraints

- Template ids, in order: `bistro, corner, maison, street, studio, gazette, orchard, bakehouse, pop, ticket`. Free: `bistro`, `corner`. Default: `bistro`.
- Fonts per template (self-hosted woff2 under `app/fonts/templates/`, never `next/font/google`):
  - bistro: Playfair Display / Plus Jakarta Sans (existing files)
  - corner: Fraunces / Nunito Sans
  - maison: Cormorant Garamond / Jost
  - street: Alfa Slab One / Archivo
  - studio: Instrument Serif / Inter
  - gazette: Zilla Slab / Spectral, with Libre Franklin for prices
  - orchard: Prata / Manrope
  - bakehouse: Chillax (Fontshare) for both
  - pop: Bowlby One SC / Sofia Sans
  - ticket: Chivo Mono for both
- Every template shows the same features: hero, menu with add-to-basket and options, deals banner and dish badges, club pop-up, reviews, hours, address, order and booking actions, chat button. No template drops a feature.
- Palette rule: `storefrontTheme` may be `"template"` (the template's own colours) or one of the five classic palettes. Free always gets `"template"`. A lapsed Pro restaurant shows Bistro with its own colours, and the saved choices are kept.
- Headline: trimmed, 1–60 characters, empty means the restaurant name. Hero photo: a Cloudinary URL (`https://res.cloudinary.com/`), empty means the first available dish with a photo.
- Sections stored as JSON `[{ "id": SectionId, "hidden": boolean }]`. `SectionId` is one of `favourites, menu, gallery, story, reviews, visit`. `menu` and `visit` can never be hidden. Unknown ids are dropped, and missing ids are added visible.
- Preview: only someone who can `settings.manage` the restaurant, via a cookie, never guests. A banner says "Previewing {Template}. Only you can see this." with a "Stop preview" link.
- Copy rules: headings serif, sentence case. No invented numbers, quotes or logos; empty data hides its section.
- Contrast: every palette's text/background pair ≥ 4.5:1 (body ink ≥ 7:1), matching the comment in `app/globals.css`.
- Repo rules: `@restura/` imports. The owner commits: there are **no commit steps**. `prisma db push` only after the owner approves it, because the database is shared with production. Browser checks run in a copy of the repo on a port other than 3000, with a throwaway "Zz" restaurant that is deleted afterwards.
- Checks per task: `npx tsc --noEmit` clean (ignore `.next/types`); `npx next lint` stays at 21 warnings, 0 errors.

## Review Focus

1. A restaurant with no dish photos, no reviews and one category: every template renders with no empty boxes, placeholder art or "0 reviews" text. Pinned by Task 1 `visibleSections` tests and Task 10 browser pass case B.
2. Long names at 390px (a 40-character restaurant name, a 45-character dish title): nothing overflows or is cut. Pinned by Task 10 case C.
3. A Pro restaurant that lapses with `maison` saved: it shows Bistro in its own colours, and gets Maison back on renewal without re-choosing. Pinned by Task 1 `resolveLook` tests.
4. A guest, or another restaurant's owner, holding a preview cookie: it is ignored. Pinned by Task 1 `previewFrom` tests and Task 4 step 4.
5. Junk in the database (unknown template id, `storefrontSections` not an array, duplicated ids): defaults, no crash. Pinned by Task 1 tests.

---

### Task 1: Template registry and rules

**Files:**
- Create: `lib/storefront/templates.ts` (pure, no imports except types)
- Test: `lib/storefront/templates.test.mts`

**Interfaces:**
- Produces:
  - `type TemplateId = "bistro" | "corner" | "maison" | "street" | "studio" | "gazette" | "orchard" | "bakehouse" | "pop" | "ticket"`
  - `STOREFRONT_TEMPLATES: readonly { id: TemplateId; name: string; plan: "FREE" | "PRO"; bestFor: string }[]`, in the Global Constraints order. Names are capitalised ids. `bestFor` is the spec table's "For" column.
  - `isTemplateId(v: unknown): v is TemplateId`, `templateOf(v: unknown): TemplateId` (unknown → `"bistro"`)
  - `type SectionId = "favourites" | "menu" | "gallery" | "story" | "reviews" | "visit"`; `SECTION_IDS: readonly SectionId[]` in that order; `LOCKED_SECTIONS: readonly SectionId[] = ["menu", "visit"]`
  - `type SectionState = { id: SectionId; hidden: boolean }[]`
  - `sectionsOf(v: unknown): SectionState`
  - `visibleSections(state: SectionState, data: { favourites: number; gallery: number; story: boolean; reviews: number }): Set<SectionId>`: hidden ones and empty ones are left out
  - `headlineOf(v: unknown, name: string | null): string`
  - `cleanHeadline(v: unknown): { ok: true; value: string | null } | { ok: false; error: string }`
  - `cleanHeroUrl(v: unknown): { ok: true; value: string | null } | { ok: false; error: string }`
  - `resolveLook(b: { storefrontTemplate: unknown; storefrontTheme: unknown }, canThemes: boolean, preview?: TemplateId | null): { template: TemplateId; palette: string }`. Palette is a classic palette id or `` `t-${template}` ``; bistro's own colours are `"tomato"`.
  - `previewFrom(cookie: string | undefined, businessId: string, canManage: boolean): TemplateId | null`. Cookie format `` `${businessId}:${templateId}` ``.

- [ ] **Step 1: Write the failing tests** in `templates.test.mts`, importing `./templates.ts`:
  - `templateOf("maison") === "maison"`; `templateOf("nope") === "bistro"`; `templateOf(undefined) === "bistro"`
  - `STOREFRONT_TEMPLATES.length === 10`; FREE ids deep-equal `["bistro","corner"]`
  - `sectionsOf(null)` deep-equals all six ids visible, in `SECTION_IDS` order
  - `sectionsOf([{id:"gallery",hidden:true},{id:"menu",hidden:true},{id:"x"},{id:"gallery",hidden:false}])`: gallery hidden (first wins), menu visible (locked), no `x`, six entries
  - `sectionsOf("junk")` equals the default
  - `visibleSections(default, {favourites:0,gallery:0,story:false,reviews:0})` deep-equals `new Set(["menu","visit"])`
  - `headlineOf("  ", "Joey's kitchen") === "Joey's kitchen"`; `headlineOf(null, null) === "Our kitchen"`
  - `cleanHeadline("x".repeat(61)).ok === false`; `cleanHeadline("  Hot momo  ")` → `{ok:true,value:"Hot momo"}`; `cleanHeadline("")` → `{ok:true,value:null}`
  - `cleanHeroUrl("https://evil.com/a.jpg").ok === false`; `cleanHeroUrl("https://res.cloudinary.com/demo/image/upload/a.jpg").ok === true`; `cleanHeroUrl("")` → value `null`
  - `resolveLook({storefrontTemplate:"maison",storefrontTheme:"olive"}, true)` → `{template:"maison",palette:"olive"}`
  - `resolveLook({storefrontTemplate:"maison",storefrontTheme:"olive"}, false)` → `{template:"bistro",palette:"tomato"}`
  - `resolveLook({storefrontTemplate:"corner",storefrontTheme:"olive"}, false)` → `{template:"corner",palette:"t-corner"}`
  - `resolveLook({storefrontTemplate:"maison",storefrontTheme:"template"}, true)` → palette `"t-maison"`
  - `resolveLook({storefrontTemplate:"bistro",storefrontTheme:"tomato"}, false)` → `{template:"bistro",palette:"tomato"}` (today's free sites unchanged)
  - preview wins over the saved template, even without Pro: `resolveLook({storefrontTemplate:"bistro",storefrontTheme:"tomato"}, false, "pop")` → `{template:"pop",palette:"t-pop"}`
  - `previewFrom("b1:pop","b1",true) === "pop"`; `previewFrom("b1:pop","b1",false) === null`; `previewFrom("b2:pop","b1",true) === null`; `previewFrom("b1:zz","b1",true) === null`; `previewFrom(undefined,"b1",true) === null`

- [ ] **Step 2: Run it and watch it fail.** Run: `node --test lib/storefront/templates.test.mts`. Expected: FAIL (module not found).
- [ ] **Step 3: Implement the module.** Keep it import-free so `node --test` runs it: copy the classic palette ids (`tomato, olive, harbour, plum, noir`) into a local constant, and add a test that imports `../themes.ts` and asserts both lists are equal, so they can't drift.
- [ ] **Step 4: Run the tests.** Same command. Expected: PASS, then the full loop from the ledger: `pass N fail 0`.

### Task 2: Database fields and saving

**Files:**
- Modify: `prisma/schema.prisma` (Business): `storefrontTemplate String @default("bistro")`, `storefrontHeadline String?`, `storefrontHero String?`, `storefrontSections Json?`
- Modify: `services/business.service.ts`: `updateBusinessTheme` data type gains the four fields
- Modify: `actions/appearance/action.ts`: `updateAppearance(businessId, changes)` also accepts `storefrontTemplate?: string; storefrontHeadline?: string; storefrontHero?: string; storefrontSections?: unknown`

**Interfaces:**
- Consumes: Task 1 `isTemplateId`, `cleanHeadline`, `cleanHeroUrl`, `sectionsOf`, `STOREFRONT_TEMPLATES`
- Produces: `updateAppearance` returns `Result` exactly as today. Error copy:
  - Pro template on Free: "This template is part of Pro. Upgrade to use it."
  - Unknown template: "Unknown website template."
  - Headline and photo: the errors from `cleanHeadline` / `cleanHeroUrl`
- Rules:
  - Headline, hero photo and sections are allowed on Free (spec level 1 is for everyone).
  - `storefrontTheme: "template"` is valid for everyone.
  - Choosing a new template also sets `storefrontTheme` to `"template"`, unless the same call sends a palette.

- [ ] **Step 1: Add the fields and validate.** Run: `npx prisma validate && npx prisma generate`. Expected: both succeed.
- [ ] **Step 2: STOP. Ask the owner to approve the database change.** Ask: "Should I run `prisma db push` to add four website-template columns to the shared production database?" Run `npx prisma db push --skip-generate` only after a yes. Expected: "in sync".
- [ ] **Step 3: Extend the action and service.** Add `"template"` to the palette check: `isStorefrontPalette(v) || v === "template"`.
- [ ] **Step 4: Run tsc.** Expected: clean.

### Task 3: Fonts and template tokens

**Files:**
- Create: `app/fonts/templates/*.woff2`. Download the latin subsets from the Google Fonts css2 API, Chillax from Fontshare (free for commercial use; keep its licence note in `app/fonts/templates/LICENSES.md`).
- Create: `app/fonts/templates.ts`: one `localFont` per family with `preload: false`, plus `templateFontClass(id: TemplateId): string`, the `.variable` class names that template needs.
- Create: `app/restaurant/templates.css`, imported by `app/restaurant/layout.tsx`. Per `[data-template="<id>"]`:
  - `--font-display`, `--font-body`, `--font-price` (where the template has one);
  - `--radius-control` (rounded-full, 0 or 16px, from the artboard) and `--radius-card`;
  - one block per template.
- Modify: `app/globals.css`:
  - nine new palettes `[data-palette="t-<id>"]` (corner … ticket), with the same token set as `tomato`, including `.dark` night bands, taking each artboard's colours;
  - `.storefront` body text uses `var(--font-body)`.

**Interfaces:**
- Produces: `templateFontClass`; palette ids `t-corner … t-ticket` (Task 1's `resolveLook` already emits them).
- Test: `lib/storefront/palettes.test.mts`. It reads `app/globals.css`, parses every `[data-palette="…"]` block, and asserts contrast:
  - foreground/background ≥ 7;
  - primary-foreground/primary, muted-foreground/background, card-foreground/card and night-foreground/night ≥ 4.5;
  - all ten own palettes (`tomato` + nine `t-*`) present.

- [ ] **Step 1: Write the palette test.** Contrast is computed from the HSL triples (WCAG relative luminance). Run: `node --test lib/storefront/palettes.test.mts`. Expected: FAIL (the `t-*` blocks are missing).
- [ ] **Step 2: Download the fonts.** If a download is blocked, stop and tell the owner which family failed.
- [ ] **Step 3: Write the font module, the template CSS and the palettes.** Tune the colours until the test passes.
- [ ] **Step 4: Verify.** `node --test lib/storefront/palettes.test.mts` → PASS; tsc clean.

### Task 4: Wiring the layout, the preview and the page

**Files:**
- Modify: `app/restaurant/[slug]/layout.tsx`:
  - call `resolveLook(record, can(record,"themes",now), preview)`;
  - set `data-template` beside `data-palette` (wrapper and `BodyAttribute`);
  - add `templateFontClass` to the wrapper;
  - show the preview banner when `preview` is set.
- Create: `app/api/storefront/preview/route.ts`:
  - GET `?b=<businessId>&t=<templateId|off>`, auth required, `allowed(b,"settings.manage")`;
  - sets or clears the httpOnly cookie `restura-preview` (30 minutes, path `/restaurant`), then redirects to `/restaurant/<b>`;
  - not added to `publicRoutes`.
- Create: `app/restaurant/[slug]/home-data.ts`: `loadHomeData(record, base): Promise<HomeData>`. Move the loading that is now in `page.tsx` into it, plus `headline` (Task 1 `headlineOf`), `heroImage` (owner photo, else the first dish with a photo) and `sections: Set<SectionId>` (Task 1 `visibleSections`).
- Create: `components/restaurant/storefront/templates/types.ts`: `type HomeData`, every field `page.tsx` builds today plus `headline`, `heroImage`, `sections`.
- Create: `components/restaurant/storefront/templates/index.tsx`: `const HOMES: Record<TemplateId, (p: { data: HomeData }) => JSX.Element>`. Until each template's task lands, entries point to Bistro.
- Modify: `app/restaurant/[slug]/page.tsx`: `return <Home data={await loadHomeData(record, base)} />` with `Home = HOMES[template]`. Read the template the same way as the layout, through a shared `lookFor(record)` helper in `home-data.ts`, so both agree.

**Interfaces:**
- Consumes: Task 1 `resolveLook`, `previewFrom`, `headlineOf`, `visibleSections`; Task 3 `templateFontClass`.
- Produces: `HomeData`, `HOMES`, `loadHomeData`, `lookFor(record): Promise<{ template: TemplateId; palette: string; preview: TemplateId | null }>`. `lookFor` reads the cookie and checks `allowed(record.id, "settings.manage")` only when the cookie is present, so guests pay no auth cost.

- [ ] **Step 1: Make the changes.** Bistro renders through `HOMES` (Task 5 moves its markup).
- [ ] **Step 2: Run tsc and lint.** Expected: clean, 21 warnings.
- [ ] **Step 3: Check the redirect.** In a copy on port 3100, open `/api/storefront/preview?b=<zz>&t=pop` signed out. Expected: a redirect to sign-in, and no cookie set.
- [ ] **Step 4: Check a forged cookie.** Set `restura-preview=<zz>:pop` by hand in a signed-out browser. Expected: the Bistro page, no banner.

### Task 5: Bistro as a template (no visual change)

**Files:**
- Create: `components/restaurant/storefront/templates/bistro/Home.tsx`, today's `page.tsx` markup taking `{ data }`. Each optional section is wrapped in `data.sections.has(id)`. The hero uses `data.headline` and `data.heroImage`.
- Modify: `templates/index.tsx`: `bistro` → this component.

- [ ] **Step 1: Move the markup.** Section ids map to components:
  - favourites → `HouseFavourites`
  - menu → `EditorialMenu`
  - gallery → `GalleryMosaic`
  - story → `StoryAndHours`
  - reviews → `GuestBook`
  - visit → `VisitSection` + `TwoWays`
- [ ] **Step 2: Compare screenshots.** Take one of Joey's kitchen, read-only, before and after, at 1280 and 390. Expected: identical apart from live data.

### Tasks 6–9: The other nine homes, built from their artboards

Each task creates `components/restaurant/storefront/templates/<id>/Home.tsx` (plus private parts in that folder) and points `HOMES[<id>]` at it.

The same rules apply to every template:
- **Reuse the live pieces:** `AddToCartButton` (dish options included), `DishOrderLink`, `DealBanner`, deal badges from `data.deals.dishBadges`, `ClubPopup` when `data.invite`, and `Reveal` only where the artboard animates.
- **Colours and fonts come only from tokens:** Tailwind's `bg-background`, `text-primary` etc., plus `var(--font-*)` and `var(--radius-*)`. No hex values, so any palette recolours the page.
- **Sections:** each one renders only if it is in `data.sections`. The hero always shows the order and booking actions that `data.ordering` and booking allow, the same rules Bistro uses today.
- **Phone width:** works at 390px. Touch targets ≥ 44px; nothing wider than the screen.
- **Checks:** run `node ~/.claude/skills/hallmark/scripts/sloplint.mjs components/restaurant/storefront/templates/<id> --genre <genre>` (static tier) and fix every FAIL. Genres:
  - editorial: maison, studio, gazette, orchard
  - playful: corner, street, bakehouse, pop
  - modern-minimal: ticket

Each task's steps:
- [ ] **Step 1: Build the home(s).**
- [ ] **Step 2: Run tsc, lint and sloplint.** Expected: clean; lint at 21 warnings.
- [ ] **Step 3: Check in the browser.** In the copy on port 3100, open the Zz restaurant with `storefrontTemplate` set to the id, at 1280 and 390. Expected:
  - matches its artboard in layout, type and signature;
  - the basket adds a dish with options;
  - no console errors.

The four tasks:
- **Task 6:** Corner, Maison. Signatures: Corner's photo dish cards, category pills and sticky basket bar; Maison's centred "tonight" menu with booking first.
- **Task 7:** Street, Studio. Signatures: Street's numbered menu cards on hard shadows; Studio's 12-column grid and ruled menu.
- **Task 8:** Gazette, Orchard. Signatures: Gazette's newspaper flag and ruled price lists with category tabs; Orchard's field-guide menu rows and figures band.
- **Task 9:** Bakehouse, Pop, Ticket. Signatures:
  - Bakehouse: the pickup card, showing the live basket, today's pickup hours ("Pickup today until {close}") and the checkout action. Restura has no pickup-time choice yet, so the artboard's time pills are left out. Outside opening hours the card says "Ordering opens at {next open}".
  - Pop: the best seller as a die-cut sticker with its price.
  - Ticket: the departures-board menu, plus the ticket card showing the live basket.

### Task 10: Settings → Appearance, and the final pass

**Files:**
- Modify: `components/dashboard/settings/AppearanceSettings.tsx`, with a new "Website template" block above the palettes:
  - ten thumbnails (a small static preview per template in its own fonts and colours), Pro ones marked "Pro";
  - each has a "Preview on my site" link to `/api/storefront/preview?b=…&t=…`, which opens in a new tab;
  - choosing calls `updateAppearance({ storefrontTemplate })`; on Free, the Pro ones open the existing upgrade prompt.
- Palettes block: a first option "Template colours" (`"template"`), then the five classics (Pro).
- A "Front page" block:
  - a headline input (60-character counter, placeholder = restaurant name);
  - a hero photo upload through `uploadImageToCloudinary` (`lib/api.ts`) with a "Use a dish photo" reset;
  - switches for favourites, gallery, story and reviews, each labelled "Show {section}". Menu and visit show as always on.
- Modify: `app/(dashboard)/[restaurantId]/(routes)/settings/appearance/page.tsx`: pass the saved template, headline, hero and sections, plus `templateFontClass` for every thumbnail.

- [ ] **Step 1: Build the settings UI.** Run tsc and lint. Expected: clean.
- [ ] **Step 2: Browser pass** in the copy on port 3100, with a Zz restaurant on Pro, then on Free. Expected:
  - **Case A:** pick each of the ten templates and load the site, at 1280 and 390. The template shows, inner pages (order, reserve, track) use its fonts and colours, and the chat button and club pop-up work.
  - **Case B:** a Zz restaurant with no dish photos, no reviews and one category, on all ten. No empty boxes.
  - **Case C:** a 40-character restaurant name and a 45-character dish title at 390. No overflow.
  - **Case D:** switch to Free. The site shows Bistro; Settings still shows the saved Pro choice marked "Pro". Preview works for the owner, and the site shows no banner in a signed-out window.
- [ ] **Step 3: Full checks.**
  - all tests: `pass N fail 0`;
  - tsc clean;
  - lint at 21 warnings;
  - `next build` in a throwaway copy succeeds;
  - delete the Zz restaurants (count 0), stop only the server started for this.
