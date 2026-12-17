// Guest assistant rules: limits, and turning the AI's tool calls into cards checked against the real
// menu. Pure, so it runs under node --test.
import { cartKey, OptionError, priceChoices, type OptionGroup, type Selection } from "../../menu/options.ts";
import { nextReset } from "../allowance.ts";

/** Guest messages a Pro restaurant gets each month (about $1–2 on the small model). */
export const CHAT_MONTHLY = 2000;
const PER_CHAT_HOUR = 30;
const PER_IP_HOUR = 60;

export type ChatDish = { id: string; title: string; description: string; price: number; image: string | null; section: string; available: boolean; groups: OptionGroup[] };

export type AddedLine = { menuId: string; name: string; quantity: number; unitPrice: number; options?: Selection; label: string; key: string };
/** What a card needs to show a dish and open the usual options picker. */
export type CardDish = { id: string; title: string; price: number; image: string | null; description: string; options: OptionGroup[] };
export type Card =
  | { kind: "dishes"; dishes: CardDish[] }
  | { kind: "added"; lines: AddedLine[] }
  | { kind: "pick"; dish: CardDish }
  | { kind: "book"; date: string; guests: number };

export function chatLimit(x: { tier: "FREE" | "PRO" | "PRO_GRACE"; on: boolean; usedThisMonth: number; chatLastHour: number; ipLastHour: number }): { ok: true } | { ok: false; reason: "off" | "monthly" | "busy" } {
  if (x.tier === "FREE" || !x.on) return { ok: false, reason: "off" };
  if (x.usedThisMonth >= CHAT_MONTHLY) return { ok: false, reason: "monthly" };
  if (x.chatLastHour >= PER_CHAT_HOUR || x.ipLastHour >= PER_IP_HOUR) return { ok: false, reason: "busy" };
  return { ok: true };
}

const cardDish = (d: ChatDish): CardDish => ({ id: d.id, title: d.title, price: d.price, image: d.image, description: d.description, options: d.groups });

const oneLine = (s: string, n: number) => s.replace(/\s+/g, " ").trim().slice(0, n);

/** The menu as the AI sees it: one dish per line, ids first so tool calls can name them. */
export function menuForPrompt(dishes: ChatDish[]): string {
  return dishes
    .map((d) => {
      const opts = d.groups.map((g) => `${g.name}(${g.min}-${g.max}): ${g.choices.map((c) => `${c.id} ${c.name} +${c.price}`).join(" / ")} [group ${g.id}]`).join("; ");
      return [d.id, d.section, oneLine(d.title, 80), d.price, oneLine(d.description, 120), d.available ? "" : "SOLD OUT", opts ? `options: ${opts}` : ""].join(" | ");
    })
    .join("\n");
}

/** Dish cards for ids the AI named: this restaurant's available dishes only, at most 3. */
export function dishCards(ids: unknown, dishes: ChatDish[]): Card | null {
  if (!Array.isArray(ids)) return null;
  const picked: ChatDish[] = [];
  for (const id of ids) {
    const d = dishes.find((x) => x.id === id && x.available);
    if (d && !picked.includes(d)) picked.push(d);
    if (picked.length === 3) break;
  }
  if (!picked.length) return null;
  return { kind: "dishes", dishes: picked.map(cardDish) };
}

/** The AI sends choices as [{group_id, choice_ids}] (strict schemas can't hold open maps); a plain map also works. */
function toSelection(choices: unknown): Selection {
  if (Array.isArray(choices)) {
    const sel: Selection = {};
    for (const c of choices) if (typeof c?.group_id === "string" && Array.isArray(c.choice_ids)) sel[c.group_id] = c.choice_ids.filter((x: unknown) => typeof x === "string");
    return sel;
  }
  if (choices && typeof choices === "object") return choices as Selection;
  return {};
}

/**
 * Basket lines for what the AI asked to add, priced from the menu (anything else the AI sends is ignored).
 * A dish whose choices don't fit becomes a "pick" card so the guest chooses in the usual picker.
 */
export function basketLines(input: unknown, dishes: ChatDish[]): Card[] {
  if (!Array.isArray(input)) return [];
  const lines: AddedLine[] = [];
  const picks: Card[] = [];
  for (const raw of input.slice(0, 10)) {
    const d = dishes.find((x) => x.id === raw?.dish_id && x.available);
    if (!d) continue;
    const quantity = Math.min(20, Math.max(1, Math.round(Number(raw?.quantity) || 1)));
    const sel = d.groups.length ? toSelection(raw?.choices) : {};
    try {
      const { extra, chosen } = priceChoices(d.groups, sel);
      const options = d.groups.length ? sel : undefined;
      lines.push({ menuId: d.id, name: d.title, quantity, unitPrice: Math.round((d.price + extra) * 100) / 100, options, label: chosen.map((c) => c.choice).join(" · "), key: cartKey(d.id, options, undefined) });
    } catch (e) {
      if (!(e instanceof OptionError)) throw e;
      picks.push({ kind: "pick", dish: cardDish(d) });
    }
  }
  return [...(lines.length ? [{ kind: "added" as const, lines }] : []), ...picks];
}

/** A "Book a table" card for a real date from today up to 90 days ahead, 1–20 guests. */
export function bookingCard(date: unknown, guests: unknown, today: string): Card | null {
  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const t = Date.parse(`${date}T00:00:00Z`);
  if (Number.isNaN(t) || new Date(t).toISOString().slice(0, 10) !== date) return null;
  const days = (t - Date.parse(`${today}T00:00:00Z`)) / 86_400_000;
  const n = Number(guests);
  if (days < 0 || days > 90 || !Number.isInteger(n) || n < 1 || n > 20) return null;
  return { kind: "book", date, guests: n };
}

/** The owner's view of the allowance, for the plan page. */
export function chatUsageLine(used: number, now: Date): string {
  const r = nextReset(now).toLocaleDateString("en-GB", { day: "numeric", month: "long", timeZone: "UTC" });
  return `Guest assistant: ${used.toLocaleString("en-US")} of ${CHAT_MONTHLY.toLocaleString("en-US")} messages used this month. Resets ${r}.`;
}
