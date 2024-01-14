"use server";

import { Availability } from "@prisma/client";
import prismadb from "@restura/lib/prismadb";
import { IProfileValue } from "@restura/lib/schema/ProfileSchema";
import { IRegisterValue } from "@restura/lib/schema/RegisterSchema";

export async function createBusiness(data: IRegisterValue, userId: string) {
  try {
    const business = await prismadb.business.create({
      data: {
        ...data,
        ownerId: userId,
      },
    });
    return business;
  } catch (e) {
    throw new Error(
      `[ERROR_BUSINESS] : ${(e as Error).message.split(":")[1]} on ${
        (e as Error).cause
      }`
    );
  }
}

export async function updateBusiness(
  businessId: string,
  updates: IProfileValue
) {
  try {
    const business = await prismadb.business.update({
      where: {
        id: businessId,
      },
      data: {
        ...updates,
      },
    });
    return business;
  } catch (e) {
    throw new Error(`[ERROR_BUSINESS] : ${(e as Error).message}`);
  }
}

export async function createBusinessAvailability(availability: Availability) {
  try {
    const business = await prismadb.availability.create({
      data: {
        ...availability,
      },
    });
    return business;
  } catch (e) {
    throw new Error(`[ERROR_BUSINESS] : ${(e as Error).message}`);
  }
}

export async function updateBusinessAvailability(
  availabilityId: string,
  updates: Availability
) {
  try {
    const business = await prismadb.availability.update({
      where: {
        id: availabilityId,
      },
      data: {
        ...updates,
      },
    });
    return business;
  } catch (e) {
    throw new Error(`[ERROR_BUSINESS] : ${(e as Error).message}`);
  }
}

export async function deleteBusinessAvailability(businessId: string) {
  try {
    const business = await prismadb.availability.deleteMany({
      where: {
        businessId: businessId,
      },
    });
    return business;
  } catch (e) {
    throw new Error(`[ERROR_BUSINESS] : ${(e as Error).message}`);
  }
}
