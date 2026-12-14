/** Orders placed from this browser, so the tracker can list them. Newest first, max 5. */
export type RecentOrder = { code: string; at: string };

const key = (businessId: string) => `restura:orders:${businessId}`;

export function getRecentOrders(businessId: string): RecentOrder[] {
  try {
    const list = JSON.parse(localStorage.getItem(key(businessId)) || "[]");
    return Array.isArray(list) ? list.filter((o) => typeof o?.code === "string") : [];
  } catch {
    return [];
  }
}

export function rememberOrder(businessId: string, code: string) {
  try {
    const list = [{ code, at: new Date().toISOString() }, ...getRecentOrders(businessId).filter((o) => o.code !== code)];
    localStorage.setItem(key(businessId), JSON.stringify(list.slice(0, 5)));
  } catch {
    // private mode / storage full: tracking by code still works
  }
}

export const trackUrl = (base: string, code: string) => `${base}/track?code=${encodeURIComponent(code)}`;
