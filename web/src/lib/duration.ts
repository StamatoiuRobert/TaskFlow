/** Durations for the "done tasks timeout": stored in minutes, shown in words. */

export const MINUTES = { minute: 1, hour: 60, day: 60 * 24, week: 60 * 24 * 7 } as const
export type DurationUnit = keyof typeof MINUTES

/** The backend's limit: 1 minute .. 1 year. */
export const MAX_TIMEOUT_MINUTES = 525_600

/** 90 → "1 hour 30 minutes", 10080 → "1 week". At most the two biggest parts. */
export function formatMinutes(total: number): string {
  const parts: string[] = []
  let rest = total
  for (const unit of ['week', 'day', 'hour', 'minute'] as const) {
    const n = Math.floor(rest / MINUTES[unit])
    if (n > 0) {
      parts.push(`${n} ${unit}${n === 1 ? '' : 's'}`)
      rest -= n * MINUTES[unit]
    }
  }
  return parts.slice(0, 2).join(' ') || '0 minutes'
}

/** Time left until `iso`, short: "3d 4h", "5h 12m", "8m", "<1m". */
export function formatRemaining(iso: string, now: number): string {
  const minutes = Math.floor((Date.parse(iso) - now) / 60_000)
  if (minutes < 1) return '<1m'
  const d = Math.floor(minutes / MINUTES.day)
  const h = Math.floor((minutes % MINUTES.day) / MINUTES.hour)
  const m = minutes % MINUTES.hour
  if (d > 0) return h > 0 ? `${d}d ${h}h` : `${d}d`
  if (h > 0) return m > 0 ? `${h}h ${m}m` : `${h}h`
  return `${m}m`
}

/** True once a done task's timeout has run out (it's then hidden; the server deletes it soon). */
export const isExpired = (expiresAt: string | null | undefined, now: number) =>
  !!expiresAt && Date.parse(expiresAt) <= now
