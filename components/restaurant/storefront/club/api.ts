/** Calls a club API route; throws the server's message on failure. */
export async function clubApi(path: "code" | "verify" | "signout" | "me", method: string, body: Record<string, unknown>) {
  const res = await fetch(`/api/club/${path}`, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Something went wrong. Please try again.");
  return data;
}

/** "Use now" hands a code to checkout through the tab's storage. */
export const codeKey = (businessId: string) => `restura-code:${businessId}`;
