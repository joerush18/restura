"use server";

import { headers } from "next/headers";
import { isOwner } from "@restura/lib/auth/owner";
import { connectLink, disconnect, paymentSettings, type PaymentSettings } from "@restura/services/payment.service";

function origin() {
  const h = headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? (host?.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

export async function getPaymentSettings(businessId: string): Promise<PaymentSettings | null> {
  if (!(await isOwner(businessId))) return null;
  return paymentSettings(businessId);
}

/** The Stripe page to open next: onboarding (new or unfinished). */
export async function startConnect(businessId: string): Promise<{ url?: string; error?: string }> {
  if (!(await isOwner(businessId))) return { error: "Not allowed" };
  try {
    return { url: await connectLink(businessId, origin()) };
  } catch {
    return { error: "Stripe didn't respond. Please try again." };
  }
}

export async function disconnectStripe(businessId: string): Promise<{ ok: boolean }> {
  if (!(await isOwner(businessId))) return { ok: false };
  await disconnect(businessId);
  return { ok: true };
}
