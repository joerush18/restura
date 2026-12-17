// Team rules: who may manage whom, the Free limit, invite tokens. Pure apart from node:crypto.
import { createHash, randomBytes } from "node:crypto";

const DAY = 86_400_000;
export const INVITE_DAYS = 7;
const FREE_LIMIT = 2; // same as FREE_STAFF_LIMIT in permissions.ts (pure modules can't import each other here)

export const normalEmail = (s: string) => s.trim().toLowerCase();

/** The invite's email must be one of the Clerk user's verified addresses. */
export function matchInviteEmail(invite: string, clerkEmails: { emailAddress: string; verified: boolean }[]): boolean {
  const want = normalEmail(invite);
  return clerkEmails.some((e) => e.verified && normalEmail(e.emailAddress) === want);
}

/**
 * May this person invite or change this member (null = a new invite) to newRole?
 * Needs team.manage. Nobody touches the owner; only the owner deals with Admins.
 */
export function canManageMember(
  actor: { kind: string; permissions: readonly string[] },
  target: { role: string; isOwner: boolean } | null,
  newRole?: string,
): boolean {
  if (!actor.permissions.includes("team.manage")) return false;
  if (target?.isOwner) return false;
  if (actor.kind === "owner") return true;
  return target?.role !== "admin" && newRole !== "admin";
}

export function canInvite(count: number, pro: boolean): { ok: true } | { ok: false; message: string } {
  if (pro || count < FREE_LIMIT) return { ok: true };
  return { ok: false, message: `Free includes ${FREE_LIMIT} staff. Upgrade to Pro to add more.` };
}

export const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export function newInviteToken(now = new Date()) {
  const token = randomBytes(32).toString("hex");
  return { token, hash: hashToken(token), expires: new Date(now.getTime() + INVITE_DAYS * DAY) };
}

/** "a***@x.com": enough to tell which address an invite went to. */
export function maskEmail(email: string): string {
  const [name, domain] = email.split("@");
  return `${name.slice(0, 1)}***@${domain ?? ""}`;
}
