"use server";

import { Prisma } from "@prisma/client";
import { currentUser } from "@clerk/nextjs";
import prismadb from "@restura/lib/prismadb";
import { isOwner } from "@restura/lib/auth/owner";
import { cleanEmail } from "@restura/lib/email/rules";
import { emailConfigured, sendViaProvider } from "@restura/lib/email/provider";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** "Talk to us about Pro": emails the Restura team. At most one request per restaurant per hour. */
export async function requestUpgrade(businessId: string, message?: string): Promise<{ ok: boolean; error?: string }> {
  if (!(await isOwner(businessId))) return { ok: false, error: "Not allowed" };
  const to = cleanEmail(process.env.PLAN_REQUEST_TO);
  if (!to || !emailConfigured()) return { ok: false, error: "Upgrade requests aren't set up yet. Please contact us directly." };

  const b = await prismadb.business.findUnique({ where: { id: businessId }, select: { name: true, email: true, phone: true, plan: true, planUntil: true } });
  if (!b) return { ok: false, error: "Restaurant not found" };
  const user = await currentUser().catch(() => null);
  const ownerEmail = user?.emailAddresses?.[0]?.emailAddress ?? b.email;
  const note = (message ?? "").trim().slice(0, 1000);
  const hour = new Date().toISOString().slice(0, 13);

  try {
    await prismadb.emailLog.create({
      data: { businessId, kind: "upgrade-request", to, dedupeKey: `upgrade-request:${businessId}:${hour}`, status: "FAILED", error: "Sending…" },
    });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      return { ok: true }; // already asked this hour
    }
    throw e;
  }

  const rows: [string, string][] = [
    ["Restaurant", b.name || "(no name)"],
    ["Restaurant id", businessId],
    ["Owner email", ownerEmail],
    ["Phone", b.phone || "—"],
    ["Current plan", `${b.plan}${b.planUntil ? ` until ${b.planUntil.toISOString().slice(0, 10)}` : ""}`],
  ];
  const res = await sendViaProvider({
    to,
    from: process.env.EMAIL_FROM ?? "",
    replyTo: cleanEmail(ownerEmail) ?? undefined,
    subject: `Pro request — ${b.name || businessId}`,
    html: `<h2>Pro upgrade request</h2><table>${rows.map(([k, v]) => `<tr><td><b>${esc(k)}</b></td><td>${esc(v)}</td></tr>`).join("")}</table>${note ? `<p><b>Message</b><br>${esc(note).replace(/\n/g, "<br>")}</p>` : ""}`,
    text: rows.map(([k, v]) => `${k}: ${v}`).join("\n") + (note ? `\n\nMessage:\n${note}` : ""),
  });
  const key = { dedupeKey: `upgrade-request:${businessId}:${hour}` };
  // A failed send frees the slot so the owner can simply try again.
  if (res.ok) await prismadb.emailLog.updateMany({ where: key, data: { status: "SENT", error: null } });
  else await prismadb.emailLog.deleteMany({ where: key });
  return res.ok ? { ok: true } : { ok: false, error: "Couldn't send. Please try again in a minute." };
}
