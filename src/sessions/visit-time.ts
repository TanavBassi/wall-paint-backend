const NEW_VISIT_AFTER_SECONDS = 30 * 60;
const LONGEST_STEP_SECONDS = 90;

/**
 * How many seconds a new signal adds to a visit, or null when it starts a new visit.
 * The page signals once a minute. After a longer silence (a closed laptop, for example)
 * only 90 seconds are added, so time away is not counted as time in the app.
 */
export function secondsToAdd(lastSeenAt: Date, now: Date): number | null {
  const gap = (now.getTime() - lastSeenAt.getTime()) / 1000;
  if (gap > NEW_VISIT_AFTER_SECONDS) return null;
  return Math.min(Math.max(gap, 0), LONGEST_STEP_SECONDS);
}
