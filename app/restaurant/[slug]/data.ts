import { currentMember } from "@restura/services/club.service";
import { parseGroups } from "@restura/lib/menu/options";
import { cache } from "react";
import { getBusinessForPublicPage } from "@restura/services/business.service";

/** One DB read per request, shared by the layout, the page and generateMetadata. */
export const getStorefrontBusiness = cache((slug: string) => getBusinessForPublicPage(slug));

export const storefrontBase = (slug: string) => `/restaurant/${slug}`;

/** Only the fields client components need. Never pass the full record: it includes bank details. */
export const publicBusiness = (b: NonNullable<Awaited<ReturnType<typeof getBusinessForPublicPage>>>) => ({
  id: b.id,
  name: b.name,
  type: b.type,
  description: b.description,
  address: b.address,
  phone: b.phone,
  email: b.email,
  logo: b.logo,
  createdAt: b.createdAt,
  availabilities: b.availabilities.map(({ day, start, end, isActive }) => ({ day, start, end, isActive })),
  SocialAccount: b.SocialAccount
    ? {
        facebook: b.SocialAccount.facebook,
        instagram: b.SocialAccount.instagram,
        twitter: b.SocialAccount.twitter,
        linkedin: b.SocialAccount.linkedin,
        whatsApp: b.SocialAccount.whatsApp,
      }
    : null,
});

export type PublicBusiness = ReturnType<typeof publicBusiness>;

/** Menu shaped for the storefront, plus a de-duplicated list of every dish. */
export function storefrontMenu(b: NonNullable<Awaited<ReturnType<typeof getBusinessForPublicPage>>>) {
  const categories = b.categories.map((category) => ({
    id: category.id,
    title: category.title,
    description: category.description || "",
    menues: category.menues.map((menu) => ({
      id: menu.id,
      title: menu.title,
      description: menu.description,
      price: menu.price,
      image: menu.image || undefined,
      preparationTime: menu.preparationTime ?? undefined,
      isAvailable: menu.isAvailable,
      options: parseGroups(menu.options),
      categories: [{ id: category.id, title: category.title }],
    })),
  }));
  const allDishes = Array.from(
    new Map(categories.flatMap((c) => c.menues).map((m) => [m.id, m])).values(),
  );
  return { categories, allDishes };
}

/** The signed-in club member for this website (one cookie + lookup per request). */
export const getMember = cache((businessId: string) => currentMember(businessId));
