import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Cake, Gift, Stamp } from "lucide-react";
import PageIntro from "@restura/components/restaurant/storefront/PageIntro";
import ClubSignIn from "@restura/components/restaurant/storefront/club/ClubSignIn";
import MyClub from "@restura/components/restaurant/storefront/club/MyClub";
import { clubPage, clubPerks, clubReady } from "@restura/services/club.service";
import { getStorefrontBusiness, storefrontBase } from "../data";

type Props = { params: { slug: string } };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const b = await getStorefrontBusiness(params.slug);
  return { title: b ? `Club · ${b.name}` : "Restaurant not found" };
}

export default async function ClubPage({ params }: Props) {
  const record = await getStorefrontBusiness(params.slug);
  if (!record || !clubReady(record)) notFound();
  const base = storefrontBase(params.slug);
  const data = await clubPage(record.id);
  const name = record.name || "Restaurant";

  const ICONS = { stamp: Stamp, gift: Gift, cake: Cake };
  const perks = clubPerks(record).map((p) => ({ icon: ICONS[p.icon], text: p.text }));

  return (
    <main className="pb-24 sm:pb-32">
      <PageIntro
        base={base}
        restaurant={name}
        eyebrow={`${name} club`}
        title={data ? `Hi${data.member.name ? ` ${data.member.name.split(/\s+/)[0]}` : ""},` : "Regulars get"}
        accent={data ? "good to see you." : "a little extra."}
        description={data ? undefined : "Join with your email to collect stamps, get rewards and see member-only deals. Ordering without joining works just the same."}
      />
      <div className="mx-auto max-w-7xl px-5 pt-12 sm:px-8">
        {data ? (
          <MyClub businessId={record.id} base={base} data={data} />
        ) : (
          <div className="grid gap-14 lg:grid-cols-12">
            <ul className="space-y-5 lg:col-span-5">
              {perks.map((p) => (
                <li key={p.text} className="flex items-center gap-4 text-lg">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-foreground/15">
                    <p.icon className="h-5 w-5 text-primary" aria-hidden />
                  </span>
                  <span className="first-letter:uppercase">{p.text}</span>
                </li>
              ))}
            </ul>
            <div className="lg:col-span-7">
              <ClubSignIn businessId={record.id} />
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
