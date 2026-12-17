/** Personal one-time codes like "JOEY-7KQ2XM". Pure (no imports) so it runs under node --test. */

// No I, O, 0 or 1: easy to read out loud and to type from an email.
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/** First four letters or digits of the restaurant's name, "CODE" if it has none. */
export function codePrefix(name: string): string {
  const p = name.normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 4);
  return p || "CODE";
}

/** prefix + 6 random characters (30 bits). The code only works with the guest's own email. */
export function makeCode(prefix: string, random: Uint8Array): string {
  let s = "";
  for (let i = 0; i < 6; i++) s += ALPHABET[(random[i] ?? 0) % ALPHABET.length];
  return `${prefix}-${s}`;
}
