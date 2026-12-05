const blockers = new Set<string>();
const listeners = new Set<() => void>();

export function setPwaChromeBlocker(id: string, active: boolean) {
  if (active) blockers.add(id);
  else blockers.delete(id);
  listeners.forEach((l) => l());
}

export function hasPwaChromeBlockers(): boolean {
  return blockers.size > 0;
}

export function subscribePwaChromeGate(cb: () => void): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}