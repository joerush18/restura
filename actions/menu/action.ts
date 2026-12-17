"use server";

import { Prisma } from "@prisma/client";
import prismadb from "@restura/lib/prismadb";
import { allowed } from "@restura/lib/auth/access";
import { IMenuValue } from "@restura/lib/schema/MenuSchema";
import { cleanGroups } from "@restura/lib/menu/options";
import * as menuService from "@restura/services/menu.service";

/** Every menu change is owner-only: look the dish's restaurant up, never trust the caller. */
async function assertOwnsMenu(menuId: string) {
  const menu = await prismadb.menu.findUnique({ where: { id: menuId }, select: { businessId: true } });
  if (!menu || !(await allowed(menu.businessId, "menu.manage"))) throw new Error("Not allowed");
}

export async function createMenu(data: IMenuValue) {
  if (!data?.businessId || !(await allowed(data.businessId, "menu.manage"))) throw new Error("[ERROR_MENU] : Not allowed");
  try {
    return await menuService.createMenu(data);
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
  await assertOwnsMenu(menuId);
  // A dish can't be moved to another restaurant through an edit.
  const { businessId: _ignored, ...rest } = updates;
  void _ignored;
  try {
    return await menuService.updateMenu(menuId, rest as IMenuValue);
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
