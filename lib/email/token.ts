import { createHmac, timingSafeEqual } from "node:crypto";

// Signs unsubscribe links so nobody can opt someone else out by guessing a URL.
export function unsubscribeToken(businessId: string, email: string): string {
  const secret = process.env.CRON_SECRET ?? "";
  return createHmac("sha256", secret).update(`${businessId}:${email.toLowerCase()}`).digest("hex").slice(0, 32);
}

export function verifyUnsubscribe(businessId: string, email: string, token: string): boolean {
  if (!process.env.CRON_SECRET || !/^[0-9a-f]{32}$/.test(token)) return false;
  return timingSafeEqual(Buffer.from(unsubscribeToken(businessId, email)), Buffer.from(token));
}
