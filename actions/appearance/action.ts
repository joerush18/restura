"use server";

import { auth } from "@clerk/nextjs";
import { revalidatePath } from "next/cache";
import { getBusinessById, updateBusinessTheme } from "@restura/services/business.service";
import { DEFAULT_ACCENT, DEFAULT_PALETTE, isDashboardAccent, isStorefrontPalette } from "@restura/lib/themes";
import { businessCan } from "@restura/lib/plans/server";
import { allowed } from "@restura/lib/auth/access";
import { cleanHeadline, cleanHeroUrl, isFreeTemplate, isTemplateId, sectionsOf, TEMPLATE_COLOURS } from "@restura/lib/storefront/templates";
import type { ThemeData } from "@restura/services/business.service";

type Result = { ok: true } | { ok: false; error: string };

type Changes = {
  dashboardTheme?: string;
  storefrontTheme?: string;
  storefrontTemplate?: string;
  storefrontHeadline?: string;
  storefrontHero?: string;
  storefrontSections?: unknown;
};

/** Saves the theme and website choices. Needs settings access; Pro templates and colours need Pro. */
export async function updateAppearance(businessId: string, changes: Changes): Promise<Result> {
  const { userId } = auth();
  if (!userId) return { ok: false, error: "Please sign in again." };

  const business = await getBusinessById(businessId);
  if (!business || !(await allowed(businessId, "settings.manage"))) {
    return { ok: false, error: "You can't change this restaurant's settings." };
  }

  const data: ThemeData = {};
  let needsPro: string | null = null;
  const pro = "Themes and colours are a Pro feature. Upgrade to use them.";
  if (changes.dashboardTheme !== undefined) {
    if (!isDashboardAccent(changes.dashboardTheme)) return { ok: false, error: "Unknown dashboard theme." };
    data.dashboardTheme = changes.dashboardTheme;
    if (data.dashboardTheme !== DEFAULT_ACCENT) needsPro = pro;
  }
  if (changes.storefrontTemplate !== undefined) {
    if (!isTemplateId(changes.storefrontTemplate)) return { ok: false, error: "Unknown website template." };
    data.storefrontTemplate = changes.storefrontTemplate;
    // A new template starts in its own colours unless a palette comes with it.
    if (changes.storefrontTheme === undefined) data.storefrontTheme = TEMPLATE_COLOURS;
    if (!isFreeTemplate(changes.storefrontTemplate)) needsPro = "This template is part of Pro. Upgrade to use it.";
  }
  if (changes.storefrontTheme !== undefined) {
    const v = changes.storefrontTheme;
    if (!isStorefrontPalette(v) && v !== TEMPLATE_COLOURS) return { ok: false, error: "Unknown website theme." };
    data.storefrontTheme = v;
    if (v !== TEMPLATE_COLOURS && v !== DEFAULT_PALETTE) needsPro ??= pro;
  }
  if (changes.storefrontHeadline !== undefined) {
    const r = cleanHeadline(changes.storefrontHeadline);
    if (!r.ok) return r;
    data.storefrontHeadline = r.value;
  }
  if (changes.storefrontHero !== undefined) {
    const r = cleanHeroUrl(changes.storefrontHero);
    if (!r.ok) return r;
    data.storefrontHero = r.value;
  }
  if (changes.storefrontSections !== undefined) data.storefrontSections = sectionsOf(changes.storefrontSections);
  if (!Object.keys(data).length) return { ok: true };
  if (needsPro && !(await businessCan(businessId, "themes"))) return { ok: false, error: needsPro };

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
