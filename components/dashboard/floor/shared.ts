import type { TableState } from "@restura/lib/floor/floor";

/** Each state has a colour AND a word, so it never relies on colour alone. */
export const STATE: Record<TableState, { label: string; node: string; dot: string; chip: string }> = {
  free: {
    label: "Free",
    node: "border-success/40 bg-success/10 text-foreground",
    dot: "bg-success",
    chip: "bg-success/10 text-success",
  },
  reserved: {
    label: "Reserved soon",
    node: "border-chart-3/50 bg-chart-3/10 text-foreground",
    dot: "bg-chart-3",
    chip: "bg-chart-3/10 text-chart-3",
  },
  seated: {
    label: "Seated",
    node: "border-foreground bg-foreground text-background",
    dot: "bg-foreground",
    chip: "bg-foreground text-background",
  },
  clearing: {
    label: "Needs clearing",
    node: "border-warning/60 bg-warning/15 text-foreground",
    dot: "bg-warning",
    chip: "bg-warning/15 text-warning",
  },
};

export const ORDER_WORD: Record<string, string> = {
  PENDING: "New order",
  CONFIRMED: "Accepted",
  PREPARING: "Cooking",
  READY: "Ready to serve",
  DELIVERED: "Served",
};

export const minutesSince = (iso: string | null, now: number) =>
  iso ? Math.max(0, Math.floor((now - new Date(iso).getTime()) / 60_000)) : 0;

export function duration(min: number) {
  return min < 60 ? `${min} min` : `${Math.floor(min / 60)} h ${min % 60} min`;
}

/** "19:30" → "7:30 pm" */
export function clock(hhmm: string) {
  const [h, m] = hhmm.split(":").map(Number);
  if (Number.isNaN(h)) return hhmm;
  return `${h % 12 || 12}:${String(m || 0).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
}

export const firstName = (n: string | null) => (n ? n.trim().split(/\s+/)[0] : "");
export const orderLink = (origin: string, businessId: string, tableId: string) =>
  `${origin}/restaurant/${businessId}/order?table=${tableId}`;
