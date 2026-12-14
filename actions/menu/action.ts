"use server";

import { IMenuValue } from "@restura/lib/schema/MenuSchema";
import * as menuService from "@restura/services/menu.service";

export async function createMenu(data: IMenuValue) {
  try {
    return await menuService.createMenu(data);
  } catch (e) {
    throw new Error(`[ERROR_MENU] : ${(e as Error).message}`);
  }
}

export async function deleteMenu(menuId: string) {
  try {
    return await menuService.deleteMenu(menuId);
  } catch (e) {
    throw new Error(`[ERROR_MENU] : ${(e as Error).message}`);
  }
}

export async function updateMenu(menuId: string, updates: IMenuValue) {
  try {
    return await menuService.updateMenu(menuId, updates);
  } catch (e) {
    throw new Error(`[ERROR_MENU] : ${(e as Error).message}`);
  }
}
