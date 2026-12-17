"use server";

import { Prisma } from "@prisma/client";
import prismadb from "@restura/lib/prismadb";
import { allowed } from "@restura/lib/auth/access";
import { IMenuValue } from "@restura/lib/schema/MenuSchema";
import { cleanGroups } from "@restura/lib/menu/options";
import { cleanDish } from "@restura/lib/menu/dish";
import * as menuService from "@restura/services/menu.service";

/** Every menu change is owner-only: look the dish's restaurant up, never trust the caller. */
async function assertOwnsMenu(menuId: string): Promise<string> {
  const menu = await prismadb.menu.findUnique({ where: { id: menuId }, select: { businessId: true } });
  if (!menu || !(await allowed(menu.businessId, "menu.manage"))) throw new Error("Not allowed");
  return menu.businessId;
}

/** The checked dish fields, plus only those categories that belong to this restaurant. */
async function dishFrom(businessId: string, data: IMenuValue) {
  const r = cleanDish(data as unknown as Record<string, unknown>);
  if (!r.ok) throw new Error(r.message);
  const asked = Array.isArray(data?.categories) ? data.categories.map(String).slice(0, 50) : [];
  const own = asked.length ? await prismadb.category.findMany({ where: { id: { in: asked }, businessId }, select: { id: true } }) : [];
  return { dish: r.dish, slug: String(data?.slug ?? "").slice(0, 100), categoryIds: own.map((c) => c.id) };
}

export async function createMenu(data: IMenuValue) {
  if (!data?.businessId || !(await allowed(data.businessId, "menu.manage"))) throw new Error("[ERROR_MENU] : Not allowed");
  const { dish, slug, categoryIds } = await dishFrom(data.businessId, data);
  try {
    return await menuService.createMenu(data.businessId, dish, slug, categoryIds);
  } catch (e) {
    throw new Error(`[ERROR_MENU] : ${(e as Error).message}`);
  }
}

export async function deleteMenu(menuId: string) {
  await assertOwnsMenu(menuId);
  try {
    return await menuService.deleteMenu(menuId);
  } catch (e) {
    throw new Error(`[ERROR_MENU] : ${(e as Error).message}`);
  }
}

export async function updateMenu(menuId: string, updates: IMenuValue) {
  // The restaurant comes from the dish itself, so an edit can't move it elsewhere.
  const businessId = await assertOwnsMenu(menuId);
  const { dish, slug, categoryIds } = await dishFrom(businessId, updates);
  try {
    return await menuService.updateMenu(menuId, dish, slug, categoryIds);
  } catch (e) {
    throw new Error(`[ERROR_MENU] : ${(e as Error).message}`);
  }
}

/** Save a dish's option groups (sizes, spice, extras). Returns a message instead of throwing for bad input. */
export async function saveMenuOptions(menuId: string, groups: unknown) {
  await assertOwnsMenu(menuId);
  const r = cleanGroups(groups);
  if ("error" in r) return { ok: false, message: r.error };
  await prismadb.menu.update({ where: { id: menuId }, data: { options: r.groups.length ? r.groups : Prisma.DbNull } });
  return { ok: true, message: "" };
}
