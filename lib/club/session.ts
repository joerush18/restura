/** Signed club cookies and hashed sign-in codes. Only node's crypto, so it runs under node --test. */
import { createHmac, timingSafeEqual } from "crypto";

const mac = (s: string, secret: string) => createHmac("sha256", secret).update(s).digest("base64url");

/** "memberId.expiryMs.mac" — the restaurant id is inside the MAC, so a cookie only works on its own website. */
export function signSession(memberId: string, businessId: string, expMs: number, secret: string): string {
  return `${memberId}.${expMs}.${mac(`${businessId}.${memberId}.${expMs}`, secret)}`;
}

export function readSession(value: string | undefined, businessId: string, nowMs: number, secret: string): string | null {
  const parts = value?.split(".");
  if (!parts || parts.length !== 3) return null;
  const [memberId, exp, sig] = parts;
  const want = Buffer.from(mac(`${businessId}.${memberId}.${exp}`, secret));
  const got = Buffer.from(sig);
  if (want.length !== got.length || !timingSafeEqual(want, got)) return null;
  return Number(exp) > nowMs ? memberId : null;
}

export function hashCode(code: string, email: string, businessId: string, secret: string): string {
  return mac(`${businessId}:${email.trim().toLowerCase()}:${code}`, secret);
}

/** 6 digits from 4 random bytes (the tiny modulo bias doesn't matter with 5 tries). */
export function makeLoginCode(random: Uint8Array): string {
  const n = ((random[0] << 24) | (random[1] << 16) | (random[2] << 8) | random[3]) >>> 0;
  return String(n % 1_000_000).padStart(6, "0");
}
