"use server";

import prismadb from "@restura/lib/prismadb";
import { allowed } from "@restura/lib/auth/access";
import { EMAIL_KINDS, type EmailKind } from "@restura/lib/email/rules";
import { emailConfigured } from "@restura/lib/email/provider";
import { previewEmail as renderPreview, sendTestEmail as sendTest } from "@restura/services/email.service";

const validZone = (tz: string) => {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return tz.length <= 64;
  } catch {
    return false;
  }
};

/** Stores the restaurant's time zone from the owner's browser, so reminders and deal hours use local time. */
export async function saveTimeZone(businessId: string, tz: string) {
  if (typeof tz !== "string" || !validZone(tz) || !(await allowed(businessId, "settings.manage"))) return;
  // NOT { timeZone: tz } alone skips rows where it's still null (SQL: NULL <> tz is unknown), so check both.
  await prismadb.business.updateMany({ where: { id: businessId, OR: [{ timeZone: null }, { NOT: { timeZone: tz } }] }, data: { timeZone: tz } });
}

// ---- Settings → Emails ----


const isKind = (k: string): k is EmailKind => EMAIL_KINDS.some((e) => e.id === k);

async function guard(businessId: string) {
  if (!(await allowed(businessId, "settings.manage"))) throw new Error("Not allowed");
}

export type EmailLogView = { id: string; kind: string; to: string; status: string; error: string | null; createdAt: string };

/** Switches, whether sending is set up (never the settings themselves), and the last 50 emails. */
export async function getEmailSettings(businessId: string) {
  await guard(businessId);
  const [business, recent] = await Promise.all([
    prismadb.business.findUnique({ where: { id: businessId }, select: { emailsOff: true } }),
    prismadb.emailLog.findMany({
      where: { businessId, kind: { not: "upgrade-request" } },
      orderBy: { createdAt: "desc" },
      take: 50,
      select: { id: true, kind: true, to: true, status: true, error: true, createdAt: true },
    }),
  ]);
  return {
    off: business?.emailsOff ?? [],
    ready: emailConfigured(),
    recent: recent.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() })) as EmailLogView[],
  };
}

export async function setEmailEnabled(businessId: string, kind: string, on: boolean) {
  await guard(businessId);
  if (!isKind(kind)) throw new Error("Unknown email");
  const b = await prismadb.business.findUnique({ where: { id: businessId }, select: { emailsOff: true } });
  const off = new Set(b?.emailsOff ?? []);
  if (on) off.delete(kind);
  else off.add(kind);
  await prismadb.business.update({ where: { id: businessId }, data: { emailsOff: Array.from(off) } });
}

export async function previewEmail(businessId: string, kind: string) {
  await guard(businessId);
  if (!isKind(kind)) throw new Error("Unknown email");
  return renderPreview(businessId, kind);
}

export async function sendTestEmail(businessId: string, kind: string) {
  await guard(businessId);
  if (!isKind(kind)) return { ok: false, error: "Unknown email" };
  return sendTest(businessId, kind);
}
