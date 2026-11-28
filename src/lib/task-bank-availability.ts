/** Reversible presentation switch. Never change stored content or publication IDs. */
export const taskBankAvailable = false;

export function taskBankViewBlocked(view: string, bookmarkKind?: string) {
  return !taskBankAvailable && (["catalog", "tasks", "mock", "mistakes", "review"].includes(view) ||
    (view === "favorites" && bookmarkKind === "task"));
}
