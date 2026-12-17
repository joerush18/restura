# Website templates: design (approved 2026-12-18)

Mockups: the "Restura website templates" canvas (10 artboards, sample restaurant).

## Intent
Restaurant management platforms let owners pick from several website looks. Restura has one layout today,
with 5 colour palettes on top. Owners should get **10 templates**: 2 on Free, all 10 on Pro. Each must
look like a real, polished restaurant website, not the same page recoloured. Pro templates are a reason to
upgrade.

## Today (what this builds on)
- One home page (`app/restaurant/[slug]/page.tsx`) made of section components in
  `components/restaurant/storefront/` (hero, marquee, featured dish, favourites, editorial menu, gallery,
  story & hours, two ways, guest book, visit).
- Colour comes from `[data-palette]` CSS variables (`lib/themes.ts`, `app/globals.css`).
  Free is locked to `tomato`; Pro picks any palette (`can(record, "themes")`).
- Fonts are self-hosted (`app/fonts/`): Playfair Display + Plus Jakarta Sans.
- Inner pages (order, reserve, track, review, club) and the cart, chat and club pop-up share components.

## The ten templates
| # | Name | Plan | For | Look | Type |
|---|------|------|-----|------|------|
| 1 | Bistro | Free | sit-down restaurants | today's site: cream paper, editorial serif, dotted-leader menu | Playfair Display / Plus Jakarta Sans |
| 2 | Corner | Free | takeaways, cafés, momo shops | ordering first: rounded photo cards with +, category pills, basket bar | Fraunces / Nunito Sans |
| 3 | Maison | Pro | fine dining, date night | dark, full-width photo hero, centred "tonight" menu, booking first | Cormorant Garamond / Jost |
| 4 | Street | Pro | burgers, street food, bars | yellow-and-black poster, chunky borders, numbered menu | Alfa Slab One / Archivo |
| 5 | Studio | Pro | cafés, ramen, wine bars | minimal grid, thin rules, lots of white space | Instrument Serif / Inter |
| 6 | Gazette | Pro | delis, diners | the name as a newspaper flag, the menu as ruled agate price lists, double rules | Zilla Slab / Spectral / Libre Franklin |
| 7 | Orchard | Pro | farm to table | deep leaf green, full-bleed photo, dish names large as a field guide, chartreuse pills | Prata / Manrope |
| 8 | Bakehouse | Pro | bakeries, cafés | cream, card-stock buttons that press, a pickup card with times in the hero, torn edge | Chillax (Fontshare, self-hosted) / same |
| 9 | Pop | Pro | desserts, bubble tea, burgers | die-cut sticker cards on hard shadows, pink and lime, best seller as a sticker with a price tag | Bowlby One SC / Sofia Sans |
| 10 | Ticket | Pro | noodle and ramen counters | mono, the menu as a departure board on ink, the order as a numbered ticket | Chivo Mono |

Templates 6 to 10 were designed with the Hallmark skill (themes Newsprint, Hedgerow, Hum, Sticker, Wayfind) and pass its lint.

All headings stay serif (saved preference); Street uses a slab serif.

## Rules
- **Template and palette are separate choices.** A template sets the layout, fonts, corners and section
  styles; the palette sets the colours. Each template has a suggested palette. Free gets Bistro or Corner,
  with the default palette only (as today). Pro gets any template with any palette.
- **Every template shows the same content**, from the same data: hero, menu (with add-to-basket and
  options), deals banner, photos, story & hours, reviews, visit, order and booking actions, chat button,
  club pop-up. No template drops a feature, and an owner never re-enters content to switch.
- **Inner pages** (order, checkout, reserve, track, review, club) keep their shared components but take
  the template's fonts, corner style and palette, so the site feels like one site.
- **Plan changes:** a Pro template on a lapsed plan shows Bistro, like palettes fall back today. The
  owner's choice is kept and comes back when they upgrade.
- **Owner edits (level 1):** on top of template and palette, an owner can set a hero headline (≤ 60
  characters, falls back to the restaurant name), a hero photo (Cloudinary upload, falls back to the first
  dish with a photo), and hide any optional section. The page is stored as an ordered list of sections
  `[{ id, hidden }]` so a later section builder (level 2: reorder, add, per-section options) needs only an
  editor screen, not a data change.
- **Choosing:** Settings → Appearance gets a "Website template" row of 5 thumbnails, Pro ones marked.
  Every owner can preview any template on their own menu before choosing (a good upgrade nudge). Guests
  never see a preview.
- Phone-first: every template works at 390px, touch targets ≥44px, text contrast ≥4.5:1, motion
  respects reduced-motion.

## Approaches considered
1. **CSS-only skins:** one page, a `data-template` attribute swaps fonts and spacing. Cheapest, but the
   five would look like the same page recoloured, which fails the "beautiful and different" goal.
2. **Shared data, per-template sections (recommended):** keep one data loader. Each template composes its
   own home page from its own hero, menu and section components, plus shared ones where they fit (story,
   reviews, visit). Inner pages stay shared and pick up template tokens. The templates really differ, and
   ordering, booking and pricing logic is written once.
3. **A separate page tree per template:** most freedom, but order, reserve and track would be copied five
   times, and every later fix done five times. Rejected.

## Build outline (for the plan)
- `Business.storefrontTemplate String @default("bistro")`, `storefrontHeadline String?`, `storefrontHero String?`, `storefrontSections Json?`: one `db push`, which needs your OK.
- `lib/themes.ts`: `STOREFRONT_TEMPLATES` (id, name, plan, suggested palette), `templateOf`, and a
  `FREE_TEMPLATES` list; tested like `paletteOf`.
- `app/restaurant/[slug]/layout.tsx`: resolve the template with the plan check, and set `data-template` for
  the font and shape variables.
- `components/restaurant/storefront/templates/<name>/Home.tsx` for each template, with page.tsx choosing one.
- Fonts: add the new families as self-hosted woff2 files (the Google download failed before), each
  scoped to its template, so a page only loads its own fonts.
- Appearance settings: thumbnails, preview link, Pro lock; `updateAppearance` validates the template
  against the plan.
- Checks: unit tests for the template rules; a browser pass of all 5 at desktop and 390px on a throwaway
  "Zz" restaurant.

## Decisions (owner, 2026-12-18)
1. All ten templates; Bistro and Corner are free, the other eight Pro.
2. Free owners may preview Pro templates on their own site (owner only, never guests).
3. Palettes stay a separate choice from the template.
4. Level 1 now (template, palette, headline, hero photo, hide sections), stored so level 2 can follow.

## Not in scope
Custom fonts per restaurant, a drag-and-drop page builder, section reordering and per-section options (level 2, later), custom domains (separate project).
