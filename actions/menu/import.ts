"use server";

import { randomUUID } from "crypto";
import { Prisma } from "@prisma/client";
import prismadb from "@restura/lib/prismadb";
import { allowed, assertCan } from "@restura/lib/auth/access";
import { planOf } from "@restura/lib/plans/features";
import { allowanceMessage, canUseAi } from "@restura/lib/ai/allowance";
import { aiStanding, logAiUsage } from "@restura/lib/ai/usage";
import { aiEnabled } from "@restura/lib/ai/provider";
import { checkImport, type DraftCategory } from "@restura/lib/menu/import";
import { createSlug } from "@restura/lib/utils/slugify";

class Refused extends Error {}

/**
 * Saves the dishes the owner ticked on the review screen, all at once. Everything is checked again
 * here, and the allowance is claimed in the same transaction, so two quick saves can't both use
 * the free import.
 */
export async function importDishes(businessId: string, drafts: DraftCategory[]): Promise<{ ok: true; count: number } | { ok: false; message: string }> {
  await assertCan(businessId, "menu.manage");
  const own = await prismadb.category.findMany({ where: { businessId }, select: { id: true } });
  const checked = checkImport(drafts, new Set(own.map((c) => c.id)));
  if (!checked.ok) return checked;
  const now = new Date();
  try {
    await prismadb.$transaction(
      async (tx) => {
        // One import at a time per restaurant, so the allowance check below can't be raced.
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${businessId + ":ai"}))`;
        const business = await tx.business.findUnique({ where: { id: businessId }, select: { plan: true, planUntil: true } });
        if (!business) throw new Refused("Restaurant not found.");
        const check = canUseAi({ tier: planOf(business, now), feature: "menu-import", ...(await aiStanding(businessId, now, tx)) });
        if (!check.ok) throw new Refused(allowanceMessage(check.reason, now));
        for (const c of checked.categories) {
          const categoryId = c.existingId ?? (await tx.category.create({ data: { title: c.name, description: "", slug: createSlug(c.name), businessId }, select: { id: true } })).id;
          // A few queries per section instead of one per dish: a long menu saves quickly even on a slow database.
          const rows = c.dishes.map(({ dish, options }) => ({
            id: randomUUID(),
            ...dish,
            slug: createSlug(dish.title),
            options: options.length ? (options as unknown as Prisma.InputJsonValue) : Prisma.DbNull,
            businessId,
          }));
          await tx.menu.createMany({ data: rows });
          await tx.category.update({ where: { id: categoryId }, data: { menues: { connect: rows.map((r) => ({ id: r.id })) } } });
        }
        await logAiUsage(tx, { businessId, feature: check.free ? "menu-import-free" : "menu-import", model: "", inputTokens: 0, outputTokens: 0 });
      },
      { timeout: 30_000 }
    );
  } catch (e) {
    if (e instanceof Refused) return { ok: false, message: e.message };
    console.error("[IMPORT] save failed:", (e as Error).message);
    return { ok: false, message: "Couldn't add the dishes. Nothing was saved, so please try again." };
  }
  return { ok: true, count: checked.count };
}

/** For the Import button: hidden, offered (with "1 free import" on Free), or explained. */
export async function menuImportStatus(businessId: string): Promise<{ enabled: boolean; free: boolean; allowed: boolean; message: string | null }> {
  const off = { enabled: false, free: false, allowed: false, message: null };
  if (!aiEnabled() || !(await allowed(businessId, "menu.manage"))) return off;
  const business = await prismadb.business.findUnique({ where: { id: businessId }, select: { plan: true, planUntil: true } });
  if (!business) return off;
  const now = new Date();
  const check = canUseAi({ tier: planOf(business, now), feature: "menu-import", ...(await aiStanding(businessId, now)) });
  return check.ok ? { enabled: true, free: check.free, allowed: true, message: null } : { enabled: true, free: false, allowed: false, message: allowanceMessage(check.reason, now) };
}
