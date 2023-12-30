"use server";

import prismadb from "@restura/lib/prismadb";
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
      `[ERROR] : ${(e as Error).message.split(":")[1]} on ${(e as Error).cause}`
    );
  }
}
