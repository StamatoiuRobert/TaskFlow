import type React from 'react'
import { useEffect, useMemo, useState } from 'react'
import { useParams } from 'react-router'
import { CircleCheck, Plus, RotateCw, Search } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { SidebarTrigger } from '@/components/ui/sidebar'
import Task from '@/components/tasks/Task'
import EditTaskDialog, { type TaskDialogTarget } from '@/components/tasks/EditTaskDialog'
import ConfirmDialog from '@/components/common/ConfirmDialog'
import { useAppLayout } from '@/hooks/useAppLayout'
import { deleteTask } from '@/api/tasksApi'
import { getProjectById, getTasksInProject } from '@/api/projectApis'
import { getAllTags } from '@/api/tagApis'
import { errorMessage } from '@/api/client'
import { TaskStatus, taskStatusLabels } from '@/types/enums'
import type { ProjectResponse } from '@/types/project'
import type { TaskResponse, Task as TaskType } from '@/types/task'
import type { TagResponse } from '@/types/tag'

type BadgeVariant = React.ComponentProps<typeof Badge>['variant']

const COLUMNS: { status: TaskStatus; variant: BadgeVariant; done?: boolean }[] = [
  { status: TaskStatus.Todo, variant: 'secondary' },
  { status: TaskStatus.InProgress, variant: 'default' },
  { status: TaskStatus.Done, variant: 'outline', done: true },
]

type BoardData = { project: ProjectResponse; tasks: TaskResponse[]; tags: TagResponse[] }

// TaskResponse only has tag ids; the card wants the tags themselves.
function toCardTask(t: TaskResponse, tagsById: Map<number, TagResponse>): TaskType {
  return {
    name: t.name,
    description: t.description ?? undefined,
    status: t.status,
    priority: t.priority,
    dueDate: t.dueDate ?? undefined,
    createdAt: t.createdAt,
    tags: t.tagIds.flatMap(id => {
      const tag = tagsById.get(id)
      return tag ? [{ name: tag.name, color: tag.color }] : []
    }),
    comments: [],
  }
}

// key={projectId}: switching project mounts a fresh board, so data/search/error start empty.
export default function ProjectPage() {
  const projectId = Number(useParams().projectId)
  return <ProjectBoard key={projectId} projectId={projectId} />
}

function ProjectBoard({ projectId }: { projectId: number }) {
  const [data, setData] = useState<BoardData | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [search, setSearch] = useState('')
  const [dialog, setDialog] = useState<TaskDialogTarget>(null)
  const [deleting, setDeleting] = useState<TaskResponse | null>(null)
  const { reloadProjects, projectsVersion } = useAppLayout()

  const newTask = (status?: TaskStatus) => setDialog({ mode: 'create', projectId, status })

  // Put the saved task into the board without a refetch: an edit replaces it (and moves it
  // to its new column), a new task is added at the end.
  const onSaved = (saved: TaskResponse) => {
    const created = dialog?.mode === 'create'
    setData(d => d && {
      ...d,
      tasks: created ? [...d.tasks, saved] : d.tasks.map(t => (t.id === saved.id ? saved : t)),
    })
    setDialog(null)
    if (created) reloadProjects()   // the sidebar's task count changed
  }

  const confirmDelete = async () => {
    const task = deleting!
    await deleteTask(task.id)   // throws on failure: ConfirmDialog shows the error and stays open
    setData(d => d && { ...d, tasks: d.tasks.filter(t => t.id !== task.id) })
    setDeleting(null)
    reloadProjects()   // the sidebar's task count changed
  }

  const retry = () => {
    setError(null)
    setAttempt(a => a + 1)
  }

  useEffect(() => {
    let cancelled = false   // ignore a response that arrives after unmount
    Promise.all([getProjectById(projectId), getTasksInProject(projectId), getAllTags()])
      .then(([project, tasks, tags]) => { if (!cancelled) setData({ project, tasks, tags }) })
      .catch(e => { if (!cancelled) setError(errorMessage(e)) })
    return () => { cancelled = true }
  }, [projectId, attempt, projectsVersion])   // projectsVersion: refetch after the project was edited in the sidebar

  const tagsById = useMemo(() => new Map(data?.tags.map(t => [t.id, t])), [data])

  const visibleTasks = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!data) return []
    if (!q) return data.tasks
    return data.tasks.filter(t =>
      t.name.toLowerCase().includes(q) || (t.description ?? '').toLowerCase().includes(q))
  }, [data, search])

  return (
    <div className="flex min-h-svh flex-col">
      <header className="flex flex-wrap items-center gap-4 border-b px-6 py-3">
        <SidebarTrigger className="-ml-2" />
        {data ? (
          <>
            <span className="text-lg font-semibold">{data.project.name}</span>
            <Separator orientation="vertical" className="h-5" />
            <Badge variant="outline">
              <span
                style={{ '--c': data.project.color } as React.CSSProperties}
                className="size-2 rounded-full bg-(--c)"
              />
              {data.tasks.length} {data.tasks.length === 1 ? 'task' : 'tasks'}
            </Badge>
          </>
        ) : (
          !error && <Skeleton className="h-6 w-48" />
        )}

        <div className="relative ml-auto w-full sm:w-64">
          <Search className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search tasks..."
            className="pl-8"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <Button onPress={() => newTask()} isDisabled={!data}>
          <Plus /> New task
        </Button>
      </header>

      {error ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
          <p className="text-sm text-destructive">Couldn't load this project: {error}</p>
          <Button variant="outline" onClick={retry}>
            <RotateCw /> Retry
          </Button>
        </div>
      ) : (
        <div className="grid flex-1 grid-cols-1 items-start gap-4 p-6 sm:grid-cols-2 lg:grid-cols-3">
          {COLUMNS.map(column => {
            const tasks = visibleTasks.filter(t => t.status === column.status)
            return (
              <section key={column.status} className="flex flex-col gap-3 rounded-xl bg-muted/50 p-3">
                <div className="flex items-center gap-2 px-1">
                  <Badge variant={column.variant}>
                    {column.done && <CircleCheck />}
                    {taskStatusLabels[column.status]}
                  </Badge>
                  {data && <span className="text-xs text-muted-foreground">{tasks.length}</span>}
                  {data && (
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      className="ml-auto"
                      onPress={() => newTask(column.status)}
                      aria-label={`New task in ${taskStatusLabels[column.status]}`}
                    >
                      <Plus />
                    </Button>
                  )}
                </div>

                {!data &&
                  Array.from({ length: 2 }, (_, i) => <Skeleton key={i} className="h-28 rounded-xl" />)}

                {data && tasks.length === 0 && (
                  <p className="px-1 py-4 text-center text-xs text-muted-foreground">
                    {search ? 'No matching tasks' : 'Nothing here'}
                  </p>
                )}

                {tasks.map(t => (
                  <Task
                    key={t.id}
                    task={toCardTask(t, tagsById)}
                    onEdit={() => setDialog({ mode: 'edit', task: t })}
                    onDelete={() => setDeleting(t)}
                    size="sm"
                    className="shadow-sm"
                  />
                ))}
              </section>
            )
          })}
        </div>
      )}

      <EditTaskDialog
        target={dialog}
        allTags={data?.tags ?? []}
        onClose={() => setDialog(null)}
        onTagCreated={tag => setData(d => d && { ...d, tags: [...d.tags, tag] })}
        onSaved={onSaved}
      />
      <ConfirmDialog
        isOpen={deleting !== null}
        title="Delete task?"
        description={
          <>
            <strong className="text-foreground">{deleting?.name}</strong> and its comments will be deleted.
            This can't be undone.
          </>
        }
        confirmLabel="Delete task"
        onConfirm={confirmDelete}
        onClose={() => setDeleting(null)}
      />
    </div>
  )
}
