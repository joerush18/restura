import CustomersView from "@restura/components/dashboard/customers/CustomersView";
import { requireAccess } from "@restura/lib/auth/access";
import UpgradeCard from "@restura/components/dashboard/plan/UpgradeCard";
import { businessCan } from "@restura/lib/plans/server";

export default async function CustomersPage({ params }: { params: { restaurantId: string } }) {
  await requireAccess(params.restaurantId, "customers.view");
  if (!(await businessCan(params.restaurantId, "customers"))) return <UpgradeCard feature="customers" className="mt-10" />;
  return <CustomersView businessId={params.restaurantId} />;
}
