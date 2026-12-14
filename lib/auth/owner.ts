import { auth } from "@clerk/nextjs";
import prismadb from "@restura/lib/prismadb";

/** True when the signed-in Clerk user owns this business. Server-only. */
export async function isOwner(businessId: string): Promise<boolean> {
  const { userId } = auth();
  if (!userId || !businessId) return false;
  const n = await prismadb.business.count({ where: { id: businessId, ownerId: userId } });
  return n > 0;
}
