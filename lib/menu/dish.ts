/** The editable fields of a dish, checked on the server. Anything else the browser sends is dropped. */
export type DishInput = { title: string; description: string; price: string; image: string | null };

export function cleanDish(raw: Record<string, unknown>): { ok: true; dish: DishInput } | { ok: false; message: string } {
  const title = String(raw?.title ?? "").trim().slice(0, 80);
  if (!title) return { ok: false, message: "Give the dish a name." };
  const n = Number(String(raw?.price ?? "").replace(/[$,\s]/g, ""));
  if (!Number.isFinite(n) || n < 0 || n > 100000) return { ok: false, message: "Enter a price like 12.50." };
  const image = String(raw?.image ?? "").trim();
  return {
    ok: true,
    dish: {
      title,
      description: String(raw?.description ?? "").trim().slice(0, 600),
      price: String(Math.round(n * 100) / 100), // stored as text, the way existing dishes are
      image: image ? image.slice(0, 500) : null, // no photo is null, never ""
    },
  };
}
