import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs";
import { allowed } from "@restura/lib/auth/access";
import { isTemplateId, PREVIEW_COOKIE } from "@restura/lib/storefront/templates";

/** Owner-only preview of a template on their own site: sets a short cookie, then opens the site. */
export async function GET(req: NextRequest) {
  const { userId } = auth();
  const b = req.nextUrl.searchParams.get("b") ?? "";
  const t = req.nextUrl.searchParams.get("t") ?? "";
  if (!userId) return NextResponse.redirect(new URL("/sign-in", req.url));
  if (!b || !(await allowed(b, "settings.manage"))) return new NextResponse("Not allowed", { status: 403 });

  const res = NextResponse.redirect(new URL(`/restaurant/${encodeURIComponent(b)}`, req.url));
  const opts = { httpOnly: true, sameSite: "lax" as const, secure: process.env.NODE_ENV === "production", path: "/restaurant" };
  if (isTemplateId(t)) res.cookies.set(PREVIEW_COOKIE, `${b}:${t}`, { ...opts, maxAge: 30 * 60 });
  else res.cookies.set(PREVIEW_COOKIE, "", { ...opts, maxAge: 0 });
  return res;
}
