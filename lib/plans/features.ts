// Which plan can use what. Pure (no imports) so it runs under node --test.
// A restaurant is Pro while planUntil is empty or in the future, then gets GRACE_DAYS before Pro features lock.

export const TRIAL_DAYS = 14;
export const GRACE_DAYS = 7;
const DAY = 86_400_000;

export type PlanName = "FREE" | "PRO";
export type Tier = "FREE" | "PRO" | "PRO_GRACE";
export type PlanFields = { plan: PlanName | string; planUntil: Date | null };

export const FEATURES = [
  {
    id: "analytics",
    name: "Analytics",
    pitch: "See what's selling, when you're busy and how this month compares.",
    perks: ["Revenue, orders and bookings over time", "Best sellers and busiest hours", "Export to a spreadsheet"],
  },
  {
    id: "customers",
    name: "Customers",
    pitch: "Know your regulars and bring them back.",
    perks: ["Every guest with their visits and spend", "Spot regulars and who hasn't been back", "Contact details in one place"],
  },
  {
    id: "floor",
    name: "Floor plan",
    pitch: "Run a busy dining room at a glance.",
    perks: ["Live table status and timeline", "Seat walk-ins and bookings in one tap", "Bookings placed at the best table"],
  },
  {
    id: "tableOrdering",
    name: "Table ordering",
    pitch: "Guests scan a QR code at the table and order straight to the kitchen.",
    perks: ["Orders arrive with the table number", "No waiting for a server", "Works with the floor plan"],
  },
  {
    id: "proEmails",
    name: "Reminder & review emails",
    pitch: "Fewer no-shows and more reviews, automatically.",
    perks: ["Booking reminder the day before", "\"How was it?\" email after each visit", "At most one review request a month per guest"],
  },
  {
    id: "themes",
    name: "Themes & colours",
    pitch: "Make your website and dashboard look like your brand.",
    perks: ["Every website theme", "Every dashboard colour", "Checked for readable contrast"],
  },
  {
    id: "removeBranding",
    name: "Your brand only",
    pitch: "Remove \"Powered by Restura\" from your website.",
    perks: ["A clean footer with just your restaurant", "Looks fully your own"],
  },
  {
    id: "deals",
    name: "Deals & discount codes",
    pitch: "Bring guests back and grow every order with deals they see on your website.",
    perks: ["Percent or amount off, free delivery, buy-X-get-Y", "Deals on the whole order or on chosen dishes", "Codes, limits, dates and happy hours"],
  },
  {
    id: "club",
    name: "Your own guest club",
    pitch: "Turn first-time guests into regulars with a club, loyalty stamps and rewards on your website.",
    perks: ["Guests join with just their email", "Loyalty stamps, welcome and birthday rewards", "Members-only deals"],
  },
  {
    id: "team",
    name: "Your whole team",
    pitch: "Give every staff member their own login with just the access their job needs.",
    perks: ["Unlimited staff (Free includes 2)", "Custom roles", "See who did what in the activity log"],
  },
  {
    id: "aiMenuImport",
    name: "Menu import",
    pitch: "Photograph your menu and we'll type it in.",
    perks: ["Photos or a PDF, up to 10 pages", "Check everything before it's added", "One free import on every plan"],
  },
  {
    id: "aiChat",
    name: "Guest assistant",
    pitch: "A chat on your website that suggests dishes and fills the basket.",
    perks: ["Answers from your own menu and hours", "Adds dishes to the guest's basket", "Read every chat to see what guests want"],
  },
] as const;

export type FeatureId = (typeof FEATURES)[number]["id"];

/** Emails that only go out on Pro. */
export const PRO_EMAIL_KINDS = ["booking-reminder", "review-request", "reward-ready"];

export function planOf(b: PlanFields, now: Date): Tier {
  if (b.plan !== "PRO") return "FREE";
  if (!b.planUntil || b.planUntil.getTime() > now.getTime()) return "PRO";
  return now.getTime() - b.planUntil.getTime() <= GRACE_DAYS * DAY ? "PRO_GRACE" : "FREE";
}

/** Every listed feature is Pro, so this is "not plain Free". Kept per-feature for later Free/Pro limits. */
export function can(b: PlanFields, feature: FeatureId, now: Date): boolean {
  void feature;
  return planOf(b, now) !== "FREE";
}

/** Whole days until Pro ends (or until grace ends). Null when there's no end date or on Free. */
export function daysLeft(b: PlanFields, now: Date): number | null {
  const tier = planOf(b, now);
  if (tier === "FREE" || !b.planUntil) return null;
  const end = b.planUntil.getTime() + (tier === "PRO_GRACE" ? GRACE_DAYS * DAY : 0);
  return Math.ceil((end - now.getTime()) / DAY);
}
