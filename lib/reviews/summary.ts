// Filtering, sorting and wording for the dashboard Reviews page. Pure (no imports) so it runs under node --test.

export type Mood = "loved" | "okay" | "unhappy";
export type ReviewSort = "newest" | "lowest" | "highest";
type ReviewLike = { rating: number; customerName: string; comment: string; createdAt: string | Date };

export const mood = (rating: number): Mood => (rating >= 4 ? "loved" : rating === 3 ? "okay" : "unhappy");

const time = (r: ReviewLike) => new Date(r.createdAt).getTime();

/** Reviews matching the chosen mood or star count and search words, in the chosen order. */
export function pickReviews<T extends ReviewLike>(
  reviews: T[],
  { mood: m, stars, query, sort = "newest" }: { mood?: Mood; stars?: number; query?: string; sort?: ReviewSort }
): T[] {
  const q = query?.trim().toLowerCase();
  const out = reviews.filter(
    (r) =>
      (!m || mood(r.rating) === m) &&
      (!stars || Math.round(r.rating) === stars) &&
      (!q || r.customerName.toLowerCase().includes(q) || r.comment.toLowerCase().includes(q))
  );
  const byStars = sort === "lowest" ? 1 : sort === "highest" ? -1 : 0;
  return out.sort((a, b) => byStars * (a.rating - b.rating) || time(b) - time(a));
}

/** One line on how guests feel overall. */
export function verdict(average: number, total: number): string {
  if (!total) return "No reviews yet";
  if (average >= 4.5) return "Guests love it here";
  if (average >= 4) return "Guests are happy";
  if (average >= 3) return "Mixed feelings";
  return "Guests are unhappy";
}
