"use server";

import { Availability } from "@prisma/client";
import { IProfileValue } from "@restura/lib/schema/ProfileSchema";
import { IRegisterValue } from "@restura/lib/schema/RegisterSchema";
import * as businessService from "@restura/services/business.service";

export async function createBusiness(data: IRegisterValue, userId: string) {
  try {
    return await businessService.createBusiness(data, userId);
  } catch (e) {
    throw new Error(`[ERROR_BUSINESS] : ${(e as Error).message}`);
  }
}

export async function updateBusiness(businessId: string, updates: IProfileValue) {
  try {
    return await businessService.updateBusiness(businessId, updates);
  } catch (e) {
    throw new Error(`[ERROR_BUSINESS] : ${(e as Error).message}`);
  }
}

export async function createBusinessAvailability(availability: Availability) {
  try {
    return await businessService.createAvailability(availability);
  } catch (e) {
    throw new Error(`[ERROR_BUSINESS] : ${(e as Error).message}`);
  }
}

export async function updateBusinessAvailability(
  availabilityId: string,
  updates: Availability
) {
  try {
    return await businessService.updateAvailability(availabilityId, updates);
  } catch (e) {
    throw new Error(`[ERROR_BUSINESS] : ${(e as Error).message}`);
  }
}

export async function deleteBusinessAvailability(businessId: string) {
  try {
    return await businessService.deleteAvailabilitiesByBusiness(businessId);
  } catch (e) {
    throw new Error(`[ERROR_BUSINESS] : ${(e as Error).message}`);
  }
}
