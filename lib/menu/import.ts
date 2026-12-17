// Menu import: the shape the AI answers in, its tidy-up into rows the owner reviews, and the
// server-side check of what the owner sends back. Pure, so it runs under node --test.
import { z } from "zod";
import { cleanDish, type DishInput } from "./dish.ts";
import { cleanGroups, type OptionGroup } from "./options.ts";

export const MAX_IMPORT = 150;

/** Strict JSON Schema for the model's structured output (every field required, no extras). */
export const MENU_JSON_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["categories", "notes"],
  properties: {
    categories: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["name", "dishes"],
        properties: {
          name: { type: "string" },
          dishes: {
            type: "array",
            items: {
              type: "object",
              additionalProperties: false,
              required: ["title", "description", "written_description", "same_as", "price", "options"],
              properties: {
                title: { type: "string" },
                description: { type: "string" },
                written_description: { type: "string" },
                same_as: { type: "string" },
                price: { type: ["number", "null"] },
                options: {
                  type: "array",
                  items: {
                    type: "object",
                    additionalProperties: false,
                    required: ["name", "min", "max", "choices"],
                    properties: {
                      name: { type: "string" },
                      min: { type: "integer" },
                      max: { type: "integer" },
                      choices: {
                        type: "array",
                        items: {
                          type: "object",
                          additionalProperties: false,
                          required: ["name", "price"],
                          properties: { name: { type: "string" }, price: { type: "number" } },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
    notes: { type: "array", items: { type: "string" } },
  },
} as const;

const Answer = z.object({
  categories: z.array(
    z.object({
      name: z.string(),
      dishes: z.array(
        z.object({
          title: z.string(),
          description: z.string(),
          written_description: z.string(),
          same_as: z.string(),
          price: z.number().nullable(),
          options: z.array(
            z.object({
              name: z.string(),
              min: z.number(),
              max: z.number(),
              choices: z.array(z.object({ name: z.string(), price: z.number() })),
            })
          ),
        })
      ),
    })
  ),
  notes: z.array(z.string()),
});
export type MenuAnswer = z.infer<typeof Answer>;

/** The model's answer, if it has the right shape and at least one dish; otherwise null. */
export function parseAnswer(raw: unknown): MenuAnswer | null {
  const r = Answer.safeParse(raw);
  if (!r.success) return null;
  return r.data.categories.some((c) => c.dishes.some((d) => d.title.trim())) ? r.data : null;
}

export type DraftFlag = "no-price" | "duplicate" | "options-dropped" | "over-limit" | "written";
/** sameAs: the dish already on the menu that this one is, when it isn't spelled the same. */
export type DraftDish = { key: string; title: string; description: string; price: string; options: OptionGroup[]; ticked: boolean; flags: DraftFlag[]; sameAs?: string };
export type DraftCategory = { name: string; existingId: string | null; dishes: DraftDish[] };

const squash = (s: string) => s.replace(/\s+/g, " ").trim();
/** "Chow mein" and "Chowmein", "Veg." and "Veg" are the same name. */
const nameKey = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
const sectionName = (s: string) => {
  let t = squash(s).slice(0, 40);
  // Printed menus shout their headings ("STARTERS"); keep mixed case like "BBQ & Grill" as written.
  if (/[A-Z]/.test(t) && t === t.toUpperCase()) t = t.toLowerCase();
  return t ? t[0].toUpperCase() + t.slice(1) : "Menu";
};
const money = (n: number | null) => (n === null || !Number.isFinite(n) || n < 0 || n > 100000 ? "" : String(Math.round(n * 100) / 100));

/** Rows for the review screen: categories matched to existing ones, prices as text, flags for the owner. */
export function toDrafts(
  a: MenuAnswer,
  existing: { categories: { id: string; title: string }[]; dishTitles: string[] },
  makeId: () => string
): { categories: DraftCategory[]; notes: string[] } {
  const known = new Map(existing.categories.map((c) => [squash(c.title).toLowerCase(), c.id]));
  const onMenu = new Map(existing.dishTitles.map((t) => [nameKey(t), squash(t)]));
  const out: DraftCategory[] = [];
  let count = 0;
  for (const c of a.categories) {
    const name = sectionName(c.name);
    let cat = out.find((o) => o.name.toLowerCase() === name.toLowerCase());
    if (!cat) out.push((cat = { name, existingId: known.get(name.toLowerCase()) ?? null, dishes: [] }));
    for (const d of c.dishes) {
      const title = squash(d.title).slice(0, 80);
      if (!title) continue;
      const flags: DraftFlag[] = [];
      const price = money(d.price);
      if (!price) flags.push("no-price");
      // The AI's "same as" only counts when it names a dish that is really on the menu.
      const sameAs = onMenu.has(nameKey(title)) ? undefined : onMenu.get(nameKey(d.same_as));
      const duplicate = onMenu.has(nameKey(title)) || !!sameAs;
      if (duplicate) flags.push("duplicate");
      const options: OptionGroup[] = [];
      for (const g of d.options.slice(0, 10)) {
        const r = cleanGroups([{ ...g, id: makeId(), choices: g.choices.map((ch) => ({ ...ch, id: makeId() })) }]);
        if ("groups" in r) options.push(...r.groups);
        else if (!flags.includes("options-dropped")) flags.push("options-dropped");
      }
      const over = ++count > MAX_IMPORT;
      if (over) flags.push("over-limit");
      // The printed description always wins; a written one only fills a gap, and the owner is told to check it.
      let description = squash(d.description).slice(0, 600);
      const written = squash(d.written_description).slice(0, 600);
      // A description that only repeats the name ("A satisfying serving of Egg Bhurji") tells the guest nothing.
      if (!description && written && !written.toLowerCase().includes(title.toLowerCase())) {
        description = written;
        flags.push("written");
      }
      cat.dishes.push({ key: makeId(), title, description, price, options, ticked: !duplicate && !over, flags, ...(sameAs ? { sameAs } : {}) });
    }
  }
  return { categories: out.filter((c) => c.dishes.length), notes: a.notes.map(squash).filter(Boolean).slice(0, 10) };
}

export type CheckedImport = { existingId: string | null; name: string; dishes: { dish: DishInput; options: OptionGroup[] }[] };

/** Re-checks what the browser sends back before anything is saved: never trust the review screen. */
export function checkImport(drafts: DraftCategory[], ownCategoryIds: Set<string>): { ok: true; categories: CheckedImport[]; count: number } | { ok: false; message: string } {
  const categories: CheckedImport[] = [];
  let count = 0;
  for (const c of Array.isArray(drafts) ? drafts : []) {
    const ticked = (Array.isArray(c?.dishes) ? c.dishes : []).filter((d) => d?.ticked === true);
    if (!ticked.length) continue;
    const name = squash(String(c?.name ?? "")).slice(0, 40);
    if (!name) return { ok: false, message: "Every section needs a name." };
    const dishes: CheckedImport["dishes"] = [];
    for (const d of ticked) {
      if (!String(d?.price ?? "").trim()) return { ok: false, message: `Add a price for ${String(d?.title ?? "a dish").trim() || "a dish"}.` };
      const r = cleanDish({ title: d.title, description: d.description, price: d.price, image: null });
      if (!r.ok) return { ok: false, message: `${String(d?.title ?? "").trim() || "A dish"}: ${r.message}` };
      const g = cleanGroups(Array.isArray(d.options) ? d.options : []);
      if ("error" in g) return { ok: false, message: `${r.dish.title}: ${g.error}` };
      dishes.push({ dish: r.dish, options: g.groups });
    }
    count += dishes.length;
    if (count > MAX_IMPORT) return { ok: false, message: `Up to ${MAX_IMPORT} dishes per import.` };
    const id = typeof c.existingId === "string" && ownCategoryIds.has(c.existingId) ? c.existingId : null;
    categories.push({ existingId: id, name, dishes });
  }
  if (!count) return { ok: false, message: "Tick at least one dish." };
  return { ok: true, categories, count };
}
