import type { GameCheck, GameState } from "./gamification";

/** A restoration period is the same rolling seven-day interval used by the legacy recovery rule. */
export const streakRestorePeriodMs = 7 * 24 * 60 * 60 * 1000;
export const overallStreakRestoreLimit = 3;
export type StreakRecovery = { lossId: string; trustedAt: number };
export type OverallStreakRecoveryPeriod = {
  startedAt: number;
  resetsAt: number;
  used: number;
};

function uniqueRecoveries(...groups: (readonly StreakRecovery[] | undefined)[]) {
  const byLoss = new Map<string, StreakRecovery>();
  for (const recovery of groups.flatMap((group) => group ?? [])) {
    if (!byLoss.has(recovery.lossId)) byLoss.set(recovery.lossId, recovery);
  }
  return [...byLoss.values()].sort((a, b) => a.trustedAt - b.trustedAt);
}

export function streakProjection(
  checks: readonly GameCheck[],
  legacyRecoveries: readonly StreakRecovery[] = [],
  overallRecoveries: readonly StreakRecovery[] = [],
  subjectRecoveries: readonly StreakRecovery[] = [],
) {
  let winStreak = 0;
  const subjectStreaks: Record<string, number> = {};
  const seen = new Set<string>();
  const globallyRestored = new Set(uniqueRecoveries(legacyRecoveries, overallRecoveries).map((recovery) => recovery.lossId));
  const subjectRestored = new Set(uniqueRecoveries(legacyRecoveries, subjectRecoveries).map((recovery) => recovery.lossId));

  for (const check of checks) {
    if (seen.has(check.taskId)) continue;
    seen.add(check.taskId);
    if (check.correct) {
      winStreak++;
      subjectStreaks[check.subjectId] = (subjectStreaks[check.subjectId] ?? 0) + 1;
    } else {
      if (!globallyRestored.has(check.attemptId)) winStreak = 0;
      if (!subjectRestored.has(check.attemptId)) subjectStreaks[check.subjectId] = 0;
    }
  }
  return { winStreak, subjectStreaks };
}

function latestLoss(game: GameState) {
  const index = game.checks.findLastIndex((check) => !check.correct);
  const loss = game.checks[index];
  if (!loss || loss.correct) return null;
  return { index, loss };
}

export function restorationOffer(game: GameState) {
  const latest = latestLoss(game);
  if (!latest || [...(game.streakRecoveries ?? []), ...(game.subjectStreakRecoveries ?? [])]
    .some((recovery) => recovery.lossId === latest.loss.attemptId)) return null;
  const before = streakProjection(game.checks.slice(0, latest.index), game.streakRecoveries, [], game.subjectStreakRecoveries);
  return before.winStreak > 0 ? { lossId: latest.loss.attemptId, value: before.winStreak } : null;
}

/** Offer for the overall streak; legacy recoveries remain valid and are not offered twice. */
export function overallRestorationOffer(game: GameState) {
  const latest = latestLoss(game);
  if (!latest || [...(game.streakRecoveries ?? []), ...(game.overallStreakRecoveries ?? [])]
    .some((recovery) => recovery.lossId === latest.loss.attemptId)) return null;
  const before = streakProjection(game.checks.slice(0, latest.index), game.streakRecoveries, game.overallStreakRecoveries);
  return before.winStreak > 0 ? { lossId: latest.loss.attemptId, value: before.winStreak } : null;
}

function periodFromRecoveries(recoveries: readonly StreakRecovery[]): OverallStreakRecoveryPeriod | null {
  let period: OverallStreakRecoveryPeriod | null = null;
  for (const recovery of [...recoveries].sort((a, b) => a.trustedAt - b.trustedAt)) {
    period = addRecoveryToPeriod(period, recovery.trustedAt);
  }
  return period;
}

function addRecoveryToPeriod(previous: OverallStreakRecoveryPeriod | null, trustedAt: number): OverallStreakRecoveryPeriod {
  if (!previous || trustedAt >= previous.resetsAt) {
    return { startedAt: trustedAt, resetsAt: trustedAt + streakRestorePeriodMs, used: 1 };
  }
  return { ...previous, used: previous.used + 1 };
}

export function overallRestorationStatus(game: GameState, trustedAt: number) {
  const period = game.overallStreakRecoveryPeriod ?? periodFromRecoveries(uniqueRecoveries(
    game.streakRecoveries, game.overallStreakRecoveries,
  ));
  if (!period || trustedAt >= period.resetsAt) {
    const startsAt = period?.resetsAt ?? null;
    return { used: 0, limit: overallStreakRestoreLimit, resetsAt: startsAt, remaining: overallStreakRestoreLimit };
  }
  const used = Math.min(overallStreakRestoreLimit, period.used);
  return { used, limit: overallStreakRestoreLimit, resetsAt: period.resetsAt, remaining: overallStreakRestoreLimit - used };
}

/**
 * Legacy subject recovery retains its original one-per-seven-days behavior and storage.
 * It does not consume any future overall recovery after migration.
 */
export function restoreStreak(game: GameState, lossId: string, trustedAt: number): GameState {
  const offer = restorationOffer(game);
  const previous = game.subjectStreakRecoveries ?? [];
  const cooldownHistory = uniqueRecoveries(game.streakRecoveries, previous);
  if (!offer || offer.lossId !== lossId || !Number.isSafeInteger(trustedAt) || trustedAt <= 0
    || (cooldownHistory.length && trustedAt - cooldownHistory.at(-1)!.trustedAt < streakRestorePeriodMs)) {
    throw Error("Восстановление доступно один раз в 7 суток. Эта потеря уже восстановлена или период ещё не прошёл.");
  }
  return { ...game, subjectStreakRecoveries: [...previous, { lossId, trustedAt }] };
}

function appendLegacyRecovery(game: GameState, lossId: string, trustedAt: number): StreakRecovery[] {
  const offer = restorationOffer({ ...game, subjectStreakRecoveries: [] });
  const previous = game.streakRecoveries ?? [];
  if (!offer || offer.lossId !== lossId || !Number.isSafeInteger(trustedAt) || trustedAt <= 0
    || (previous.length && trustedAt - previous.at(-1)!.trustedAt < streakRestorePeriodMs)) {
    throw Error("Invalid legacy recovery");
  }
  return [...previous, { lossId, trustedAt }];
}

export function restoreOverallStreak(game: GameState, lossId: string, trustedAt: number): GameState {
  const offer = overallRestorationOffer(game);
  const previous = game.overallStreakRecoveries ?? [];
  const history = uniqueRecoveries(game.streakRecoveries, previous);
  const status = overallRestorationStatus(game, trustedAt);
  if (!offer || offer.lossId !== lossId || !Number.isSafeInteger(trustedAt) || trustedAt <= 0
    || (history.length > 0 && trustedAt < history.at(-1)!.trustedAt)) {
    throw Error("Эта потеря уже восстановлена или восстановление сейчас недоступно.");
  }
  if (status.remaining <= 0) {
    throw Error(`Лимит восстановлений общей серии исчерпан. Он обновится ${new Date(status.resetsAt ?? trustedAt).toLocaleString("ru-RU")}.`);
  }
  const nextRecovery = { lossId, trustedAt };
  const overallStreakRecoveries = [...previous, nextRecovery];
  const priorPeriod = game.overallStreakRecoveryPeriod ?? periodFromRecoveries(uniqueRecoveries(
    game.streakRecoveries, previous,
  ));
  const overallStreakRecoveryPeriod = !priorPeriod || trustedAt >= priorPeriod.resetsAt
    ? { startedAt: trustedAt, resetsAt: trustedAt + streakRestorePeriodMs, used: 1 }
    : { ...priorPeriod, used: priorPeriod.used + 1 };
  return { ...game, overallStreakRecoveries, overallStreakRecoveryPeriod };
}

export function parseStreakRecoveries(value: unknown, checks: GameCheck[]): StreakRecovery[] {
  if (!Array.isArray(value)) return [];
  let recoveries: StreakRecovery[] = [];
  const candidates = new Map(value.filter((recovery) => recovery && typeof recovery === "object")
    .map((recovery) => [(recovery as StreakRecovery).lossId, recovery as StreakRecovery]));
  for (let index = 0; index < checks.length; index++) {
    const recovery = candidates.get(checks[index].attemptId);
    if (recovery) {
      try {
        recoveries = appendLegacyRecovery({ version: 2, checks: checks.slice(0, index + 1), xpEvents: [], streakRecoveries: recoveries },
          recovery.lossId, recovery.trustedAt);
      } catch { /* Invalid/replayed recovery never grants credit. */ }
    }
  }
  return recoveries;
}

export function parseSubjectRecoveries(value: unknown, checks: GameCheck[], legacyRecoveries: StreakRecovery[]): StreakRecovery[] {
  if (!Array.isArray(value)) return [];
  let recoveries: StreakRecovery[] = [];
  const candidates = new Map(value.filter((recovery) => recovery && typeof recovery === "object")
    .map((recovery) => [(recovery as StreakRecovery).lossId, recovery as StreakRecovery]));
  for (let index = 0; index < checks.length; index++) {
    const recovery = candidates.get(checks[index].attemptId);
    if (recovery) {
      try {
        recoveries = restoreStreak({ version: 2, checks: checks.slice(0, index + 1), xpEvents: [],
          streakRecoveries: legacyRecoveries, subjectStreakRecoveries: recoveries }, recovery.lossId, recovery.trustedAt)
          .subjectStreakRecoveries ?? [];
      } catch { /* Invalid/replayed recovery never grants subject credit. */ }
    }
  }
  return recoveries;
}

export function parseOverallRecoveries(
  value: unknown,
  checks: GameCheck[],
  legacyRecoveries: StreakRecovery[],
): StreakRecovery[] {
  // Old saves have one shared recovery list. Keep it as a migration seed for the quota,
  // while storing only new, overall-scoped operations in the new ledger.
  const raw = Array.isArray(value) ? value : [];
  let recoveries: StreakRecovery[] = [];
  const candidates = new Map(raw.filter((recovery) => recovery && typeof recovery === "object")
    .map((recovery) => [(recovery as StreakRecovery).lossId, recovery as StreakRecovery]));
  for (let index = 0; index < checks.length; index++) {
    const recovery = candidates.get(checks[index].attemptId);
    if (recovery) {
      try {
        recoveries = restoreOverallStreak({ version: 2, checks: checks.slice(0, index + 1), xpEvents: [],
          streakRecoveries: legacyRecoveries, overallStreakRecoveries: recoveries,
          overallStreakRecoveryPeriod: periodFromRecoveries(uniqueRecoveries(legacyRecoveries, recoveries)) ?? undefined },
        recovery.lossId, recovery.trustedAt)
          .overallStreakRecoveries ?? [];
      } catch { /* Invalid, duplicate, or over-limit history is ignored. */ }
    }
  }
  return recoveries;
}

export function parseOverallStreakRecoveryPeriod(
  value: unknown,
  recoveries: StreakRecovery[],
  legacyRecoveries: StreakRecovery[] = [],
): OverallStreakRecoveryPeriod | undefined {
  const derived = periodFromRecoveries(uniqueRecoveries(legacyRecoveries, recoveries));
  if (!derived || !value || typeof value !== "object") return derived ?? undefined;
  const candidate = value as Partial<OverallStreakRecoveryPeriod>;
  // Trust only metadata that exactly matches the recovery journal; the journal is canonical.
  if (candidate.startedAt === derived.startedAt && candidate.resetsAt === derived.resetsAt
    && candidate.used === derived.used) return { ...derived };
  return derived;
}

/** No Date.now/local-clock fallback. HTTPS same-origin response is the time authority. */
export async function trustedStreakTime() {
  let response: Response;
  try {
    response = await fetch(`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/`, { method: "HEAD", cache: "no-store" });
  } catch {
    throw Error("Не удалось проверить серверное время. Подключитесь к интернету и повторите.");
  }
  const time = Date.parse(response.headers.get("date") ?? "");
  if (!response.ok || !Number.isSafeInteger(time)) {
    throw Error("Не удалось проверить серверное время. Подключитесь к интернету и повторите.");
  }
  return time;
}
