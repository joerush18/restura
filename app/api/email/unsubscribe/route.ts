import prismadb from "@restura/lib/prismadb";
import { cleanEmail } from "@restura/lib/email/rules";
import { verifyUnsubscribe } from "@restura/lib/email/token";

export const dynamic = "force-dynamic";

const page = (title: string, body: string, status = 200) =>
  new Response(
    `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${title}</title></head>
<body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#f4f4f5;font-family:-apple-system,Segoe UI,Helvetica,Arial,sans-serif">
<div style="max-width:420px;margin:24px;padding:32px;background:#fff;border-radius:16px;text-align:center">
<h1 style="font-size:20px;margin:0 0 8px">${title}</h1><p style="color:#555;line-height:1.5;margin:0">${body}</p></div></body></html>`,
    { status, headers: { "Content-Type": "text/html; charset=utf-8" } }
  );

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Checks the link; returns the restaurant's name, or null if the link is bad. */
async function check(url: URL) {
  const businessId = url.searchParams.get("b") ?? "";
  const email = cleanEmail(url.searchParams.get("e"));
  const token = url.searchParams.get("t") ?? "";
  if (!businessId || !email || !verifyUnsubscribe(businessId, email, token)) return null;
  const business = await prismadb.business.findUnique({ where: { id: businessId }, select: { name: true } });
  return business ? { businessId, email, name: business.name || "this restaurant" } : null;
}

const bad = () => page("Link not valid", "This unsubscribe link is broken or out of date.", 400);

// GET only asks: email scanners open links automatically, so the opt-out itself needs a button press (POST).
export async function GET(req: Request) {
  const url = new URL(req.url);
  const ok = await check(url);
  if (!ok) return bad();
  return page(
    "Stop these emails?",
    `You won't get "How was it?" or reward emails from ${esc(ok.name)} any more. Emails about your own orders and bookings still arrive.
<form method="post" action="${esc(url.pathname + url.search)}" style="margin:20px 0 0">
<button type="submit" style="font:inherit;font-weight:600;padding:12px 22px;border:0;border-radius:999px;background:#111;color:#fff;cursor:pointer">Unsubscribe</button></form>`
  );
}

export async function POST(req: Request) {
  const ok = await check(new URL(req.url));
  if (!ok) return bad();
  await prismadb.emailOptOut.upsert({
    where: { businessId_email: { businessId: ok.businessId, email: ok.email } },
    create: { businessId: ok.businessId, email: ok.email },
    update: {},
  });
  return page("You're unsubscribed", `You won't get review requests or reward emails from ${esc(ok.name)} again.`);
}
