// Dish options (sizes, spice, extras). Pure (no imports) so it runs under node --test.

export type OptionChoice = { id: string; name: string; price: number; isAvailable?: boolean };
/** min 1 / max 1 = pick one (required); min 0 / max 1 = pick one (optional); max N = pick up to N. */
export type OptionGroup = { id: string; name: string; min: number; max: number; choices: OptionChoice[] };
/** groupId → chosen choice ids */
export type Selection = Record<string, string[]>;
export type ChosenOption = { group: string; choice: string; price: number };

/** A problem with the customer's choices; the message is safe to show them. */
export class OptionError extends Error {}

const cents = (n: number) => Math.round(n * 100) / 100;

/** Read groups stored on a dish, dropping anything malformed. */
export function parseGroups(json: unknown): OptionGroup[] {
  if (!Array.isArray(json)) return [];
  return json.filter(
    (g): g is OptionGroup =>
      !!g && typeof g.id === "string" && typeof g.name === "string" && Array.isArray(g.choices) && g.choices.length > 0
  );
}

/** Validate and tidy what the dashboard editor sends. */
export function cleanGroups(input: unknown): { groups: OptionGroup[] } | { error: string } {
  if (!Array.isArray(input)) return { error: "Options weren't sent correctly." };
  const groups: OptionGroup[] = [];
  const ids = new Set<string>();
  for (const g of input) {
    const name = String(g?.name ?? "").trim().slice(0, 40);
    if (!name) return { error: "Every option group needs a name." };
    const choices: OptionChoice[] = [];
    for (const c of Array.isArray(g?.choices) ? g.choices : []) {
      const cname = String(c?.name ?? "").trim().slice(0, 40);
      const price = Number(c?.price ?? 0);
      if (!cname) return { error: `Every choice in ${name} needs a name.` };
      if (!Number.isFinite(price) || price < 0 || price > 1000) return { error: `Check the price of ${cname} in ${name}.` };
      const id = String(c?.id ?? "").slice(0, 40);
      if (!id || ids.has(id)) return { error: "Options weren't sent correctly." };
      ids.add(id);
      choices.push({ id, name: cname, price: cents(price), isAvailable: c?.isAvailable !== false });
    }
    if (!choices.length) return { error: `Add at least one choice to ${name}.` };
    const min = Math.max(0, Math.round(Number(g?.min) || 0));
    const max = Math.max(1, Math.round(Number(g?.max) || 1));
    if (min > max || max > choices.length) return { error: `${name} asks for more picks than it has choices.` };
    const id = String(g?.id ?? "").slice(0, 40);
    if (!id || ids.has(id)) return { error: "Options weren't sent correctly." };
    ids.add(id);
    groups.push({ id, name, min, max, choices });
  }
  if (groups.length > 10) return { error: "That's a lot of option groups. Keep it to 10." };
  return { groups };
}

/** Price a customer's choices against the dish's groups. Throws OptionError when they don't fit. */
export function priceChoices(groups: OptionGroup[], selection: Selection | undefined | null): { extra: number; chosen: ChosenOption[] } {
  const sel = selection ?? {};
  for (const gid of Object.keys(sel)) {
    if (!groups.some((g) => g.id === gid)) throw new OptionError("One of the options is no longer available.");
  }
  const chosen: ChosenOption[] = [];
  for (const g of groups) {
    const picked = Array.from(new Set(Array.isArray(sel[g.id]) ? sel[g.id] : []));
    if (picked.length < g.min) throw new OptionError(`Choose your ${g.name.toLowerCase()}.`);
    if (picked.length > g.max) throw new OptionError(g.max === 1 ? `Choose one ${g.name}.` : `Choose up to ${g.max} ${g.name}.`);
    for (const c of g.choices) {
      if (!picked.includes(c.id)) continue;
      if (c.isAvailable === false) throw new OptionError(`${c.name} is sold out.`);
      chosen.push({ group: g.name, choice: c.name, price: c.price });
    }
    if (chosen.filter((c) => c.group === g.name).length !== picked.length) throw new OptionError("One of the options is no longer available.");
  }
  return { extra: cents(chosen.reduce((s, c) => s + c.price, 0)), chosen };
}

/** "Large · Extra cheese · “no onions”" */
export function optionSummary(chosen: unknown, note?: string | null) {
  // Stored as JSON on the order line, so read it defensively.
  const parts = (Array.isArray(chosen) ? chosen : [])
    .map((c) => (c && typeof c.choice === "string" ? c.choice : ""))
    .filter(Boolean);
  const n = note?.trim();
  if (n) parts.push(`“${n}”`);
  return parts.join(" · ");
}

/** Cart line identity: same dish + same choices + same note = same line. */
export function cartKey(menuId: string, selection: Selection | undefined, note: string | undefined) {
  const parts = Object.keys(selection ?? {})
    .filter((k) => (selection![k] ?? []).length)
    .sort()
    .map((k) => `${k}=${[...selection![k]].sort().join(",")}`);
  const n = note?.trim();
  return [menuId, ...parts, ...(n ? [`note=${n}`] : [])].join("|");
}

/**
 * Turns a past order line's stored choices (by name) back into today's selection (by id), to order it
 * again. null when it can't be repeated as-is: a choice is gone or sold out, or a required group is empty.
 */
export function selectionFromChosen(groups: OptionGroup[], chosen: unknown): Selection | null {
  const sel: Selection = Object.fromEntries(groups.map((g) => [g.id, []]));
  for (const c of Array.isArray(chosen) ? chosen : []) {
    const g = groups.find((x) => x.name === c?.group);
    const choice = g?.choices.find((x) => x.name === c?.choice && x.isAvailable !== false);
    if (!g || !choice) return null;
    sel[g.id].push(choice.id);
  }
  for (const g of groups) if (sel[g.id].length < g.min || sel[g.id].length > g.max) return null;
  return groups.length ? sel : {};
}
