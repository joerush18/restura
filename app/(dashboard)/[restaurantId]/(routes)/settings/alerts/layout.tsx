import { requireAccess } from "@restura/lib/auth/access";

// Pages here can't check access themselves (some are client components), so the segment does.
export default async function Gate({ children, params }: { children: React.ReactNode; params: { restaurantId: string } }) {
  await requireAccess(params.restaurantId, "settings.manage");
  return children;
}
