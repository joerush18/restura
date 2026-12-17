import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isAdmin, listPlans } from "@restura/actions/admin/action";
import PlanTable from "@restura/components/admin/PlanTable";

export const metadata: Metadata = { title: "Admin · Restura", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function AdminPage() {
  if (!(await isAdmin())) notFound();
  const rows = await listPlans();
  return (
    <main className="mx-auto max-w-6xl px-4 py-10 md:px-8">
      <h1 className="text-3xl font-bold">Restaurants & plans</h1>
      <p className="mt-1 text-muted-foreground">Switch restaurants between Free and Pro. Only the Restura team can see this page.</p>
      <PlanTable initial={rows} />
    </main>
  );
}
