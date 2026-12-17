"use client";

import { useEffect } from "react";
import { saveTimeZone } from "@restura/actions/email/action";

/** Saves the browser's time zone to the restaurant when it differs (used for booking reminders). */
export default function TimeZoneSync({ businessId, saved }: { businessId: string; saved: string | null }) {
  useEffect(() => {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (tz && tz !== saved) saveTimeZone(businessId, tz).catch(() => {});
  }, [businessId, saved]);
  return null;
}
