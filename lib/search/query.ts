/** Clean a search box value. null = too little to search (fewer than 2 letters/digits). */
export function normalizeQuery(raw: string): { text: string; digits: string | null } | null {
  const text = raw.trim().replace(/\s+/g, " ");
  if (text.replace(/[^\p{L}\p{N}]/gu, "").length < 2) return null;
  const digits = text.replace(/\D/g, "");
  return { text, digits: digits.length >= 3 ? digits : null };
}
