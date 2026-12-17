"use server";

import prismadb from "@restura/lib/prismadb";
import { assertCan } from "@restura/lib/auth/access";

/** Settings → Restaurant details → Dine-in payment. */
export async function setDineInPayment(businessId: string, value: "AT_END" | "ON_ORDER") {
  await assertCan(businessId, "settings.manage");
  if (value !== "AT_END" && value !== "ON_ORDER") throw new Error("Not allowed");
  await prismadb.business.update({ where: { id: businessId }, data: { dineInPayment: value } });
  return { ok: true };
}

export async function getDineInPayment(businessId: string) {
  await assertCan(businessId, "settings.manage");
  const b = await prismadb.business.findUnique({ where: { id: businessId }, select: { dineInPayment: true } });
  return b?.dineInPayment ?? "AT_END";
}
