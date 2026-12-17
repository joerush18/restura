import { headers } from "next/headers";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import prismadb from "@restura/lib/prismadb";
import { allowed } from "@restura/lib/auth/access";
import { byName } from "@restura/services/booking.service";
import PrintButton from "./PrintButton";

export const metadata = { title: "Table QR codes", robots: { index: false } };

/** One card per table: scan to order with that table already picked. Owner only. */
export default async function TableQrSheet({ params }: { params: { restaurantId: string } }) {
  if (!(await allowed(params.restaurantId, "floor.layout"))) notFound();
  const business = await prismadb.business.findUnique({ where: { id: params.restaurantId }, select: { id: true, name: true } });
  if (!business) notFound();
  const tables = (await prismadb.table.findMany({ where: { businessId: business.id, isActive: true }, select: { id: true, name: true } })).sort(byName);

  const h = headers();
  const origin = `${h.get("x-forwarded-proto") ?? "http"}://${h.get("x-forwarded-host") ?? h.get("host")}`;
  const cards = await Promise.all(
    tables.map(async (t) => ({
      ...t,
      svg: await QRCode.toString(`${origin}/restaurant/${business.id}/order?table=${t.id}`, { type: "svg", margin: 0 }),
    }))
  );

  return (
    <main className="mx-auto max-w-4xl bg-white p-8 text-black print:p-0">
      <div className="mb-8 flex items-center justify-between print:hidden">
        <p className="text-sm text-neutral-600">{cards.length} tables · cut along the lines</p>
        <PrintButton />
      </div>
      <div className="grid grid-cols-2 gap-0 sm:grid-cols-3">
        {cards.map((c) => (
          <section key={c.id} className="flex break-inside-avoid flex-col items-center border border-dashed border-neutral-300 p-6 text-center">
            <p className="text-xs uppercase tracking-[0.25em] text-neutral-500">{business.name}</p>
            <p className="mt-1 text-2xl font-bold">{c.name}</p>
            <div className="my-4 h-36 w-36 [&>svg]:h-full [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: c.svg }} />
            <p className="text-sm font-semibold">Scan to order</p>
            <p className="text-xs text-neutral-500">No app needed. Your table is already picked.</p>
          </section>
        ))}
      </div>
    </main>
  );
}
