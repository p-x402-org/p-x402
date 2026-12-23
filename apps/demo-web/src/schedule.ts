/** Milliseconds from `now` to the next time the UTC clock reads `hour`:00. */
export function msUntilUtcHour(now: number, hour: number): number {
  const next = new Date(now)
  next.setUTCHours(hour, 0, 0, 0)
  if (next.getTime() <= now) next.setUTCDate(next.getUTCDate() + 1)
  return next.getTime() - now
}

/**
 * One check of a daily schedule: runs `task` when the wall clock has reached the next `hour`:00
 * UTC, then aims at the one after. Reading the wall clock on every check, instead of one long
 * timer, keeps it right when the machine is suspended across the hour (the first check after it
 * wakes runs the task) and when a timer fires a moment early (it cannot run twice for one day).
 */
export function dailyCheck(
  hour: number,
  task: () => void,
  now: () => number = Date.now,
): () => void {
  if (!Number.isInteger(hour) || hour < 0 || hour > 23) {
    throw new Error("hour must be an integer between 0 and 23")
  }
  let due = now() + msUntilUtcHour(now(), hour)
  return () => {
    const t = now()
    if (t < due) return
    due = t + msUntilUtcHour(t, hour)
    try {
      task()
    } catch (error) {
      console.error("demo-web: scheduled task failed", error)
    }
  }
}

/** Runs `task` every day at `hour`:00 UTC, checked once a minute. Returns a function that stops it. */
export function everyDayAtUtcHour(
  hour: number,
  task: () => void,
  now: () => number = Date.now,
  checkEveryMs = 60_000,
): () => void {
  const timer = setInterval(dailyCheck(hour, task, now), checkEveryMs)
  return () => clearInterval(timer)
}
