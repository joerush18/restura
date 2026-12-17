/** Member settings and birthdays. Pure (no imports) so it runs under node --test. */

export type MemberInput = { name?: unknown; birthMonth?: unknown; birthDay?: unknown; marketing?: unknown };
export type CleanMember = { name: string | null; birthMonth: number | null; birthDay: number | null; marketing: boolean };

const DAYS = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

export function cleanMemberInput(raw: MemberInput): { ok: true; value: CleanMember } | { ok: false; error: string } {
  const name = typeof raw.name === "string" ? raw.name.trim() : "";
  if (name.length > 60) return { ok: false, error: "Keep your name under 60 characters" };
  const num = (v: unknown) => (v === null || v === undefined || v === "" ? null : Number(v));
  const m = num(raw.birthMonth);
  const d = num(raw.birthDay);
  if ((m === null) !== (d === null)) return { ok: false, error: "Pick both a month and a day for your birthday" };
  if (m !== null && d !== null && (!Number.isInteger(m) || !Number.isInteger(d) || m < 1 || m > 12 || d < 1 || d > DAYS[m - 1])) {
    return { ok: false, error: "That birthday isn't a real date" };
  }
  return { ok: true, value: { name: name || null, birthMonth: m, birthDay: d, marketing: raw.marketing === true } };
}

const leap = (y: number) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;

/** 29 February birthdays are celebrated on the 28th in other years. */
export function birthdayToday(month: number, day: number, today: { year: number; month: number; day: number }): boolean {
  if (month === 2 && day === 29 && !leap(today.year)) return today.month === 2 && today.day === 28;
  return today.month === month && today.day === day;
}

export function localDate(now: Date, tz: string | null): { year: number; month: number; day: number } {
  const read = (timeZone: string) => {
    const p = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(now);
    const get = (t: string) => Number(p.find((x) => x.type === t)?.value);
    return { year: get("year"), month: get("month"), day: get("day") };
  };
  try {
    return read(tz || "UTC");
  } catch {
    return read("UTC");
  }
}

type RewardKind = "PERCENT" | "AMOUNT" | "FREE_DELIVERY";
export type ClubSettings = {
  clubOn: boolean;
  loyaltyOn: boolean; loyaltyEvery: number; loyaltyRewardKind: RewardKind; loyaltyRewardValue: number;
  welcomeOn: boolean; welcomeKind: RewardKind; welcomeValue: number;
  birthdayOn: boolean; birthdayKind: RewardKind; birthdayValue: number;
};

function reward(kind: unknown, value: unknown, what: string): { ok: true; kind: RewardKind; value: number } | { ok: false; error: string } {
  if (kind !== "PERCENT" && kind !== "AMOUNT" && kind !== "FREE_DELIVERY") return { ok: false, error: `Pick what the ${what} gives` };
  if (kind === "FREE_DELIVERY") return { ok: true, kind, value: 0 };
  const v = Number(value);
  if (kind === "PERCENT" && !(v >= 1 && v <= 100)) return { ok: false, error: `The ${what} percent must be between 1 and 100` };
  if (kind === "AMOUNT" && !(v > 0 && v <= 10_000)) return { ok: false, error: `The ${what} amount must be more than 0` };
  return { ok: true, kind, value: Math.round(v * 100) / 100 };
}

export function cleanClubSettings(raw: Record<string, unknown>): { ok: true; value: ClubSettings } | { ok: false; error: string } {
  const every = Number(raw.loyaltyEvery);
  if (!Number.isInteger(every) || every < 3 || every > 20) return { ok: false, error: "Orders for a reward must be between 3 and 20" };
  const l = reward(raw.loyaltyRewardKind, raw.loyaltyRewardValue, "loyalty reward");
  if (!l.ok) return l;
  const w = reward(raw.welcomeKind, raw.welcomeValue, "welcome reward");
  if (!w.ok) return w;
  const b = reward(raw.birthdayKind, raw.birthdayValue, "birthday treat");
  if (!b.ok) return b;
  return {
    ok: true,
    value: {
      clubOn: raw.clubOn === true,
      loyaltyOn: raw.loyaltyOn === true, loyaltyEvery: every, loyaltyRewardKind: l.kind, loyaltyRewardValue: l.value,
      welcomeOn: raw.welcomeOn === true, welcomeKind: w.kind, welcomeValue: w.value,
      birthdayOn: raw.birthdayOn === true, birthdayKind: b.kind, birthdayValue: b.value,
    },
  };
}
