import { getAvailableExamDefinitions } from "./exams";
import { isActiveSubject } from "./subjects";

export type SubscriptionPeriod = "monthly" | "season" | "summer";
export type SeasonPricePhase = "autumn" | "january";
export const subscriptionTimezone = "Europe/Moscow" as const;

/** Agreed product prices. They are not a checkout or a payment entitlement. */
export const subscriptionPrices = {
  currency: "RUB",
  monthly: { one: 500, three: 800, fourOrMore: 1000 },
  season: {
    autumn: { 1: 500, 3: 800, 4: 1000, 5: 1000 },
    january: { 1: 500, 3: 800, 4: 1000, 5: 1000 },
  },
  summer: { 1: 500, 3: 800, 4: 1000, 5: 1000 },
  trial: { days: 7, slots: 3, cardRequired: false, autoRenew: false },
} as const;

export type SubscriptionSubject = { id: string; title: string };
const subjectTitles: Readonly<Record<string, string>> = { math: "Математика" };
/** OGE and EGE mathematics are the same subject, not two paid slots. */
export const supportedSubscriptionSubjects: readonly SubscriptionSubject[] = [
  ...new Set(getAvailableExamDefinitions().map((exam) => exam.subjectId)),
].map((id) => ({ id, title: subjectTitles[id] ?? id }));
/** Selection only. Existing purchased slots and entitlement validation retain the full registry. */
export const selectableSubscriptionSubjects = supportedSubscriptionSubjects.filter(s =>
  isActiveSubject("ОГЭ", s.id) || isActiveSubject("ЕГЭ", s.id));

export type ExamSeasonConfig = {
  year: number;
  timezone: typeof subscriptionTimezone;
  /** Calendar dates YYYY-MM-DD, including reserve days of the MAIN period only. */
  ogeMainPeriodEndsOn: string | null;
  egeMainPeriodEndsOn: string | null;
  /** Optional inclusive sale cutoff. Null means the confirmed season's final day. */
  seasonSalesCloseOn: string | null;
  verification: {
    status: "unverified" | "verified";
    sourceUrls: readonly string[];
    checkedAt: string | null;
  };
};

/** Official schedules are unavailable in this environment: dates must not be guessed. */
export const subscriptionSeasons: readonly ExamSeasonConfig[] = [2026, 2027].map((year) => ({
  year,
  timezone: subscriptionTimezone,
  ogeMainPeriodEndsOn: null,
  egeMainPeriodEndsOn: null,
  seasonSalesCloseOn: null,
  verification: { status: "unverified", sourceUrls: [], checkedAt: null },
}));

/** Two subjects have no agreed price; never normalize them to a paid three-slot plan. */
export function normalizeSlotCount(slots: number): number | null {
  return Number.isSafeInteger(slots) && slots > 0 ? slots : null;
}

export function getSubscriptionPrice(
  period: SubscriptionPeriod,
  slots: number,
  phase: SeasonPricePhase = "autumn",
): number | null {
  if (!["monthly", "season", "summer"].includes(period)) return null;
  const capacity = normalizeSlotCount(slots);
  if (capacity === null || capacity === 2) return null;
  if (period === "monthly") {
    const price = capacity === 1 ? subscriptionPrices.monthly.one :
      capacity === 3 ? subscriptionPrices.monthly.three : subscriptionPrices.monthly.fourOrMore;
    return Number.isSafeInteger(price) && price > 0 ? price : null;
  }
  const prices: Readonly<Record<number, number>> = period === "season"
    ? subscriptionPrices.season[phase] : subscriptionPrices.summer;
  return capacity >= 4 ? 1000 : prices?.[capacity] ?? null;
}
