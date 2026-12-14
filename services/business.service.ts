import prismadb from "@restura/lib/prismadb";
import { IProfileValue } from "@restura/lib/schema/ProfileSchema";
import { IRegisterValue } from "@restura/lib/schema/RegisterSchema";
import { Availability } from "@prisma/client";

export async function getBusinessById(id: string) {
  return prismadb.business.findFirst({ where: { id } });
}

export async function getBusinessByOwner(ownerId: string) {
  return prismadb.business.findFirst({ where: { ownerId } });
}

export async function getBusinessForDashboard(id: string) {
  return prismadb.business.findFirst({
    where: { id },
    include: {
      categories: { include: { menues: true } },
      menues: { include: { categories: true } },
    },
  });
}

export async function getBusinessForProfile(id: string) {
  return prismadb.business.findFirst({
    where: { id },
    include: { availabilities: true, SocialAccount: true },
  });
}

export async function getBusinessForPublicPage(id: string) {
  return prismadb.business.findFirst({
    where: { id },
    include: {
      categories: { include: { menues: true } },
      availabilities: true,
      bankDetail: true,
      SocialAccount: true,
    },
  });
}

export async function createBusiness(data: IRegisterValue, ownerId: string) {
  return prismadb.business.create({ data: { ...data, ownerId } });
}

export async function updateBusiness(id: string, data: IProfileValue) {
  return prismadb.business.update({ where: { id }, data });
}

export async function updateBusinessTheme(
  id: string,
  data: { dashboardTheme?: string; storefrontTheme?: string },
) {
  return prismadb.business.update({ where: { id }, data, select: { id: true } });
}

export async function getAvailabilitiesByBusiness(businessId: string) {
  return prismadb.availability.findMany({
    where: { businessId, isActive: true },
    orderBy: { day: "asc" },
  });
}

export async function createAvailability(data: Omit<Availability, "id">) {
  return prismadb.availability.create({ data });
}

export async function updateAvailability(
  id: string,
  data: Partial<Pick<Availability, "start" | "end" | "isActive">>
) {
  return prismadb.availability.update({ where: { id }, data });
}

export async function deleteAvailability(id: string) {
  return prismadb.availability.delete({ where: { id } });
}

export async function deleteAvailabilitiesByBusiness(businessId: string) {
  return prismadb.availability.deleteMany({ where: { businessId } });
}
