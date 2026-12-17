"use server";

import { auth } from "@clerk/nextjs";
import { revalidatePath } from "next/cache";
import { getBusinessById, updateBusinessTheme } from "@restura/services/business.service";
import { DEFAULT_ACCENT, DEFAULT_PALETTE, isDashboardAccent, isStorefrontPalette } from "@restura/lib/themes";
import { businessCan } from "@restura/lib/plans/server";
import { allowed } from "@restura/lib/auth/access";

type Result = { ok: true } | { ok: false; error: string };

/** Saves the theme choices. Needs settings access. */
export async function updateAppearance(
  businessId: string,
  changes: { dashboardTheme?: string; storefrontTheme?: string },
): Promise<Result> {
  const { userId } = auth();
  if (!userId) return { ok: false, error: "Please sign in again." };

  const business = await getBusinessById(businessId);
  if (!business || !(await allowed(businessId, "settings.manage"))) {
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
  const custom =
    (data.dashboardTheme !== undefined && data.dashboardTheme !== DEFAULT_ACCENT) ||
    (data.storefrontTheme !== undefined && data.storefrontTheme !== DEFAULT_PALETTE);
  if (custom && !(await businessCan(businessId, "themes"))) {
    return { ok: false, error: "Themes and colours are a Pro feature. Upgrade to use them." };
  }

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
