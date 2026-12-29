import { useEffect, useRef, useState } from 'react'
import { getTasksInProject } from '@/api/projectApis'
import { dueDeadline, dueLevel } from '@/lib/due'
import type { ProjectResponse } from '@/types/project'
import type { TaskResponse } from '@/types/task'

/**
 * "An hour left" reminders for tasks in all of the user's projects (not just the open board).
 * While the app is open in a tab, it checks every 30 s; a task gets one reminder per due date,
 * shown in the app and, if the user allowed it (Profile → Preferences), as a system notification.
 * Nothing runs when TaskFlow isn't open: there's no push server.
 */

export type DueReminder = { taskId: number; projectId: number; name: string; deadline: number }

const CHECK_EVERY = 30_000            // look at the clock
const REFETCH_EVERY = 5 * 60_000      // reload the tasks (picks up edits made elsewhere)
const STORAGE_KEY = 'dueReminders'    // already-reminded "taskId:dueDate" → deadline, survives reloads

function loadSent(): Record<string, number> {
  try {
    const sent = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') as Record<string, number>
    // Forget reminders whose deadline is long gone, so the list doesn't grow forever
    const cutoff = Date.now() - 24 * 60 * 60_000
    return Object.fromEntries(Object.entries(sent).filter(([, deadline]) => deadline > cutoff))
  } catch {
    return {}
  }
}

export function useDueReminders(projects: ProjectResponse[], onOpen: (projectId: number) => void) {
  const [reminders, setReminders] = useState<DueReminder[]>([])
  const tasks = useRef<TaskResponse[]>([])
  const openRef = useRef(onOpen)
  useEffect(() => { openRef.current = onOpen })

  useEffect(() => {
    let cancelled = false

    const check = () => {
      const now = Date.now()
      const sent = loadSent()
      const fresh: DueReminder[] = []
      for (const t of tasks.current) {
        if (dueLevel(t, now) !== 'urgent' || !t.dueDate) continue
        const key = `${t.id}:${t.dueDate}`
        if (sent[key]) continue
        const deadline = dueDeadline(t.dueDate)
        sent[key] = deadline
        fresh.push({ taskId: t.id, projectId: t.projectId, name: t.name, deadline })
      }
      if (fresh.length === 0) return
      localStorage.setItem(STORAGE_KEY, JSON.stringify(sent))
      setReminders(r => [...r, ...fresh])

      if ('Notification' in window && Notification.permission === 'granted') {
        for (const r of fresh) {
          const n = new Notification('Due in under an hour', {
            body: r.name,
            tag: `due-${r.taskId}`,   // one notification per task, even with several tabs open
          })
          n.onclick = () => { window.focus(); openRef.current(r.projectId); n.close() }
        }
      }
    }

    const refetch = () =>
      Promise.all(projects.map(p => getTasksInProject(p.id).catch(() => [] as TaskResponse[])))
        .then(lists => {
          if (cancelled) return
          tasks.current = lists.flat()
          check()
        })

    refetch()
    const checker = window.setInterval(check, CHECK_EVERY)
    const refetcher = window.setInterval(refetch, REFETCH_EVERY)
    window.addEventListener('focus', refetch)   // back to the tab: catch up right away
    return () => {
      cancelled = true
      window.clearInterval(checker)
      window.clearInterval(refetcher)
      window.removeEventListener('focus', refetch)
    }
  }, [projects])

  const dismiss = (taskId: number) => setReminders(r => r.filter(x => x.taskId !== taskId))
  return { reminders, dismiss }
}
