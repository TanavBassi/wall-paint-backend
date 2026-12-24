const DAY_MS = 86_400_000;

/** Returns the time zone if the computer knows it, otherwise UTC. */
export function safeTimeZone(name: string): string {
  try {
    new Intl.DateTimeFormat('en', { timeZone: name });
    return name;
  } catch {
    return 'UTC';
  }
}

/** The last `count` calendar days in a time zone, oldest first, as "2026-12-24". */
export function lastDays(count: number, timeZone: string, now: Date): string[] {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const part = (type: string) => parts.find((p) => p.type === type)!.value;
  // Counting back from noon UTC means clock changes in spring and autumn cannot skip a day.
  const today = Date.parse(
    `${part('year')}-${part('month')}-${part('day')}T12:00:00Z`,
  );
  return Array.from({ length: count }, (_, i) =>
    new Date(today - (count - 1 - i) * DAY_MS).toISOString().slice(0, 10),
  );
}
