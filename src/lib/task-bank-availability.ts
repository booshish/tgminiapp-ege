/** Reversible presentation switch. Never change stored content or publication IDs. */
export const taskBankAvailable = false;
/** Explicit small release while the retained historical bank remains paused. */
export const availableTaskIds: readonly string[] = [
  "oge-math-count-ratio-20261205-light",
  "oge-math-count-ratio-20261205-models",
  "oge-math-count-ratio-20261205-sequence",
];
const available = new Set(availableTaskIds);
export function isTaskAvailableToUser(task: {id:string}) {
  return taskBankAvailable || available.has(task.id);
}

export function taskBankViewBlocked(view: string, bookmarkKind?: string, taskId?:string) {
  if (!taskBankAvailable && available.size) {
    if (view === "catalog") return false;
    if (view === "tasks") return Boolean(taskId && !available.has(taskId));
  }
  return !taskBankAvailable && (["catalog", "tasks", "mock", "mistakes", "review"].includes(view) ||
    (view === "favorites" && bookmarkKind === "task"));
}
