import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import prismadb from "@restura/lib/prismadb";
import { assertCan } from "@restura/lib/auth/access";
import { planOf } from "@restura/lib/plans/features";
import { allowanceMessage, canUseAi } from "@restura/lib/ai/allowance";
import { aiStanding, logAiUsage } from "@restura/lib/ai/usage";
import { cleanFiles } from "@restura/lib/ai/files";
import { aiEnabled, readMenu } from "@restura/lib/ai/provider";
import { toDrafts } from "@restura/lib/menu/import";

// Reading a long menu can take a minute; the AI call itself is cut off at 90s.
export const maxDuration = 120;

const fail = (status: number, error: string) => NextResponse.json({ error }, { status });

/** Reads uploaded menu photos or a PDF and returns rows for the owner to review. Saves nothing. */
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const businessId = typeof body?.businessId === "string" ? body.businessId : "";
  try {
    await assertCan(businessId, "menu.manage");
  } catch {
    return fail(403, "Not allowed");
  }
  if (!aiEnabled()) return fail(404, "Menu import isn't switched on.");

  const now = new Date();
  const business = await prismadb.business.findUnique({ where: { id: businessId }, select: { plan: true, planUntil: true } });
  if (!business) return fail(404, "Restaurant not found.");
  const check = canUseAi({ tier: planOf(business, now), feature: "menu-import", ...(await aiStanding(businessId, now)) });
  if (!check.ok) return fail(402, allowanceMessage(check.reason, now));

  const files = cleanFiles(body?.files, process.env.NEXT_PUBLIC_CLOUD_NAME ?? "");
  if (!files) return fail(400, "Add up to 10 photos, or one PDF.");

  const [categories, dishes] = await Promise.all([
    prismadb.category.findMany({ where: { businessId }, select: { id: true, title: true } }),
    prismadb.menu.findMany({ where: { businessId }, select: { title: true } }),
  ]);
  const dishTitles = dishes.map((d) => d.title);
  const read = await readMenu(files, AbortSignal.timeout(90_000), { writeDescriptions: body?.writeDescriptions === true, existingTitles: dishTitles });
  // Every read is logged for cost; only saved imports count toward the allowance.
  if (read.usage) await logAiUsage(prismadb, { businessId, feature: "menu-import-read", ...read.usage }).catch(() => {});
  if (!read.ok) {
    if (read.reason === "timeout") return fail(504, "Reading took too long. Please try again.");
    if (read.reason === "failed") return fail(502, "Couldn't reach the menu reader. Please try again in a minute.");
    return fail(422, "We couldn't find a menu in these files. Try a clearer photo, taken straight on, in good light.");
  }

  return NextResponse.json(toDrafts(read.answer, { categories, dishTitles }, randomUUID));
}
