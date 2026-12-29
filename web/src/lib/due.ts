import { TaskStatus } from '@/types/enums'

/**
 * Due dates. The app stores only a date ("2026-12-30T00:00:00Z"), so a task counts as due at the
 * END of that day, in the user's own time zone: it's still on time all through the 30th.
 */

const HOUR = 60 * 60 * 1000
const DAY = 24 * HOUR

/** Moment the task is overdue (ms): local midnight after the due date. */
export function dueDeadline(dueDate: string): number {
  const [y, m, d] = dueDate.slice(0, 10).split('-').map(Number)
  return new Date(y, m - 1, d + 1).getTime()
}

/** normal: more than a day left; soon: under a day (yellow); urgent: under an hour (red + reminder). */
export type DueLevel = 'normal' | 'soon' | 'urgent'

/** How close the deadline is; null when there's no due date, it has passed, or the task is done. */
export function dueLevel(task: { dueDate?: string | null; status: TaskStatus }, now: number): DueLevel | null {
  if (!task.dueDate || task.status === TaskStatus.Done) return null
  const left = dueDeadline(task.dueDate) - now
  if (left <= 0) return null
  if (left <= HOUR) return 'urgent'
  if (left <= DAY) return 'soon'
  return 'normal'
}

/** "3d 4h", "5h 12m", "8m", "<1m" until the deadline. */
export function formatDueIn(dueDate: string, now: number): string {
  const minutes = Math.floor((dueDeadline(dueDate) - now) / 60_000)
  if (minutes < 1) return '<1m'
  const d = Math.floor(minutes / 1440)
  const h = Math.floor((minutes % 1440) / 60)
  const m = minutes % 60
  if (d > 0) return h > 0 ? `${d}d ${h}h` : `${d}d`
  if (h > 0) return m > 0 ? `${h}h ${m}m` : `${h}h`
  return `${m}m`
}
