"use server";

import { auth } from "@clerk/nextjs";
import { Availability } from "@prisma/client";
import prismadb from "@restura/lib/prismadb";
import { allowed } from "@restura/lib/auth/access";
import { IProfileValue } from "@restura/lib/schema/ProfileSchema";
import { IRegisterValue } from "@restura/lib/schema/RegisterSchema";
import * as businessService from "@restura/services/business.service";

/** Copy only the listed fields: callers can send anything, e.g. ownerId. */
function pick<T extends object, K extends keyof T>(obj: T, keys: K[]) {
  const out = {} as Pick<T, K>;
  for (const k of keys) if (obj && obj[k] !== undefined) out[k] = obj[k];
  return out;
}

async function assertOwner(businessId: string | undefined | null) {
  if (!businessId || !(await allowed(businessId, "settings.manage"))) throw new Error("[ERROR_BUSINESS] : Not allowed");
}

/** The new restaurant belongs to whoever is signed in. The second argument is ignored (kept for old callers). */
export async function createBusiness(data: IRegisterValue, _userId?: string) {
  const { userId } = auth();
  if (!userId) throw new Error("[ERROR_BUSINESS] : Please sign in again.");
  const fields = pick(data, ["restaurantPresence", "email", "name", "type", "country", "address", "phone"]);
  try {
    return await businessService.createBusiness(fields as IRegisterValue, userId);
  } catch (e) {
    throw new Error(`[ERROR_BUSINESS] : ${(e as Error).message}`);
  }
}

export async function updateBusiness(businessId: string, updates: IProfileValue) {
  await assertOwner(businessId);
  const fields = pick(updates, ["email", "name", "description", "type", "country", "address", "phone"]);
  try {
    return await businessService.updateBusiness(businessId, fields as IProfileValue);
  } catch (e) {
    throw new Error(`[ERROR_BUSINESS] : ${(e as Error).message}`);
  }
}

export async function createBusinessAvailability(availability: Availability) {
  await assertOwner(availability?.businessId);
  const fields = pick(availability, ["day", "start", "end", "businessId", "isActive"]);
  try {
    return await businessService.createAvailability(fields as Omit<Availability, "id">);
  } catch (e) {
    throw new Error(`[ERROR_BUSINESS] : ${(e as Error).message}`);
  }
}

export async function updateBusinessAvailability(availabilityId: string, updates: Availability) {
  const row = await prismadb.availability.findUnique({ where: { id: availabilityId }, select: { businessId: true } });
  await assertOwner(row?.businessId);
  try {
    // Only the hours can change; the day and restaurant stay put.
    return await businessService.updateAvailability(availabilityId, pick(updates, ["start", "end", "isActive"]));
  } catch (e) {
    throw new Error(`[ERROR_BUSINESS] : ${(e as Error).message}`);
  }
}

export async function deleteBusinessAvailability(businessId: string) {
  await assertOwner(businessId);
  try {
    return await businessService.deleteAvailabilitiesByBusiness(businessId);
  } catch (e) {
    throw new Error(`[ERROR_BUSINESS] : ${(e as Error).message}`);
  }
}
