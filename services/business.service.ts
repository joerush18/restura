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

/** The restaurant a staff member works at (the one they joined first), or null. */
export async function getStaffHome(userId: string) {
  return prismadb.staffMember.findFirst({ where: { userId, status: "ACTIVE" }, orderBy: { joinedAt: "asc" }, select: { businessId: true } });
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
  // New restaurants start with a 14-day Pro trial.
  const planUntil = new Date(Date.now() + 14 * 86_400_000);
  return prismadb.business.create({ data: { ...data, ownerId, plan: "PRO", planUntil } });
}

export async function updateBusiness(id: string, data: IProfileValue) {
  return prismadb.business.update({ where: { id }, data });
}

export type ThemeData = {
  dashboardTheme?: string;
  storefrontTheme?: string;
  storefrontTemplate?: string;
  storefrontHeadline?: string | null;
  storefrontHero?: string | null;
  storefrontSections?: { id: string; hidden: boolean }[];
};

export async function updateBusinessTheme(id: string, data: ThemeData) {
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
