import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireAccess } from "@restura/lib/auth/access";
import WaiterView from "@restura/components/dashboard/waiter/WaiterView";

export const metadata: Metadata = { title: "Take order · Restura" };
export const dynamic = "force-dynamic";

/** The order screen for one table. It's opened from a table on the floor plan; without a table, that's where you go. */
export default async function TakeOrderPage({ params, searchParams }: { params: { restaurantId: string }; searchParams?: { table?: string } }) {
  await requireAccess(params.restaurantId, "orders.take");
  const table = typeof searchParams?.table === "string" ? searchParams.table : null;
  if (!table) redirect(`/${params.restaurantId}/table-status`);
  return <WaiterView businessId={params.restaurantId} initialTable={table} />;
}
