import { cache } from "react";
import { cookies } from "next/headers";
import { can } from "@restura/lib/plans/features";
import { allowed } from "@restura/lib/auth/access";
import { PREVIEW_COOKIE, previewFrom, resolveLook, type TemplateId } from "@restura/lib/storefront/templates";
import type { getStorefrontBusiness } from "./data";

type Record = NonNullable<Awaited<ReturnType<typeof getStorefrontBusiness>>>;

/** The template and palette this visitor sees. Shared by the layout and the home page so both agree. */
export const lookFor = cache(async (record: Record): Promise<{ template: TemplateId; palette: string; preview: TemplateId | null }> => {
  const cookie = cookies().get(PREVIEW_COOKIE)?.value;
  // Only check sign-in when a preview cookie is present, so guests pay nothing.
  const preview = cookie ? previewFrom(cookie, record.id, await allowed(record.id, "settings.manage")) : null;
  return { ...resolveLook(record, can(record, "themes", new Date()), preview), preview };
});
