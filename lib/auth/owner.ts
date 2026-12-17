import { auth } from "@clerk/nextjs";
import { notFound, redirect } from "next/navigation";
import prismadb from "@restura/lib/prismadb";

/** True when the signed-in Clerk user owns this business. Server-only. For staff-aware checks use lib/auth/access.ts. */
export async function isOwner(businessId: string): Promise<boolean> {
  const { userId } = auth();
  if (!userId || !businessId) return false;
  const n = await prismadb.business.count({ where: { id: businessId, ownerId: userId } });
  return n > 0;
}

/**
 * For dashboard pages and layouts: signed-out people go to sign-in, anyone else
 * who doesn't own the restaurant gets a 404 (so it doesn't reveal the restaurant exists).
 * Call it in every page that loads data, not only the layout: Next.js can render a
 * page without re-running its layout.
 */
export async function requireOwner(businessId: string): Promise<void> {
  const { userId } = auth();
  if (!userId) redirect("/sign-in");
  if (!(await isOwner(businessId))) notFound();
}
