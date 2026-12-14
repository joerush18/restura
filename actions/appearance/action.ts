"use server";

import { auth } from "@clerk/nextjs";
import { revalidatePath } from "next/cache";
import { getBusinessById, updateBusinessTheme } from "@restura/services/business.service";
import { isDashboardAccent, isStorefrontPalette } from "@restura/lib/themes";

type Result = { ok: true } | { ok: false; error: string };

/** Saves the owner's theme choices. Only the business owner can change them. */
export async function updateAppearance(
  businessId: string,
  changes: { dashboardTheme?: string; storefrontTheme?: string },
): Promise<Result> {
  const { userId } = auth();
  if (!userId) return { ok: false, error: "Please sign in again." };

  const business = await getBusinessById(businessId);
  if (!business || business.ownerId !== userId) {
    return { ok: false, error: "You can't change this restaurant's settings." };
  }

  const data: { dashboardTheme?: string; storefrontTheme?: string } = {};
  if (changes.dashboardTheme !== undefined) {
    if (!isDashboardAccent(changes.dashboardTheme)) return { ok: false, error: "Unknown dashboard theme." };
    data.dashboardTheme = changes.dashboardTheme;
  }
  if (changes.storefrontTheme !== undefined) {
    if (!isStorefrontPalette(changes.storefrontTheme)) return { ok: false, error: "Unknown website theme." };
    data.storefrontTheme = changes.storefrontTheme;
  }
  if (!Object.keys(data).length) return { ok: true };

  try {
    await updateBusinessTheme(businessId, data);
  } catch (e) {
    console.error("[APPEARANCE] save failed:", e);
    return { ok: false, error: "Couldn't save. Please try again." };
  }
  revalidatePath(`/${businessId}`, "layout");
  revalidatePath(`/restaurant/${businessId}`, "layout");
  return { ok: true };
}
