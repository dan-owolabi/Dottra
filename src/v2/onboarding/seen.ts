// Whether an account has had the welcome (and the tour, if they took it), per browser. It's a
// convenience, not a record: if storage is blocked or cleared, the welcome simply shows again.
const key = (userId: string) => `dottra:onboarded:${userId}`;

export function hasSeenOnboarding(userId: string): boolean {
  try {
    return localStorage.getItem(key(userId)) !== null;
  } catch {
    return false;
  }
}

export function markOnboardingSeen(userId: string): void {
  try {
    localStorage.setItem(key(userId), new Date().toISOString());
  } catch {
    /* storage blocked: it shows again next time, which is harmless */
  }
}
