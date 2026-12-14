import type { Metadata } from "next";
import { notFound } from "next/navigation";
import PageIntro from "@restura/components/restaurant/storefront/PageIntro";
import ReviewForm from "@restura/components/restaurant/storefront/ReviewForm";
import { getReviewStats } from "@restura/services/review.service";
import { getStorefrontBusiness, storefrontBase } from "../data";

type Props = { params: { slug: string } };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const b = await getStorefrontBusiness(params.slug);
  return { title: b ? `Write a review · ${b.name}` : "Restaurant not found" };
}

export default async function ReviewPage({ params }: Props) {
  const record = await getStorefrontBusiness(params.slug);
  if (!record) notFound();
  const stats = await getReviewStats(record.id);
  const base = storefrontBase(params.slug);
  const signed = stats.total;

  return (
    <main className="pb-24 sm:pb-32">
      <PageIntro
        base={base}
        restaurant={record.name || "Restaurant"}
        eyebrow="Guest book"
        title="Sign the"
        accent="guest book."
        description="Eaten with us lately? A line or two helps the kitchen, and the next guest."
      />
      <div className="mx-auto grid max-w-7xl gap-14 px-5 pt-12 sm:px-8 lg:grid-cols-12">
        <aside className="lg:col-span-4">
          <p className="font-display text-[7rem] font-semibold leading-[0.8] tabular-nums text-foreground/10" aria-hidden>
            {String(signed + 1).padStart(3, "0")}
          </p>
          <p className="mt-4 text-sm text-muted-foreground">
            {signed === 0
              ? "You'd be the very first page."
              : `${signed} ${signed === 1 ? "guest has" : "guests have"} signed before you.`}
          </p>
        </aside>
        <div className="lg:col-span-8">
          <ReviewForm businessId={record.id} base={base} />
        </div>
      </div>
    </main>
  );
}
