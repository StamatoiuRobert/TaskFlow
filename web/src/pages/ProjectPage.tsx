import type React from 'react'
import { useEffect, useState } from 'react'
import { useParams } from 'react-router'
import {
  ArrowDown, ArrowRight, ArrowUp, Circle, CircleCheck, CircleDot, Filter, FilterX, Pencil, Plus,
  RotateCw, Search, Tags, TextCursorInput, Trash2, X, type LucideIcon,
} from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { SidebarTrigger } from '@/components/ui/sidebar'
import Task from '@/components/tasks/Task'
import TaskDragPreview from '@/components/tasks/TaskDragPreview'
import { endTaskDrag, startTaskDrag, taskDropTarget } from '@/lib/taskDrag'
import { cn } from '@/lib/utils'
import { isExpired } from '@/lib/duration'
import EditTaskDialog, { type TaskDialogTarget } from '@/components/tasks/EditTaskDialog'
import ConfirmDialog from '@/components/common/ConfirmDialog'
import ContextMenu, { type ContextMenuEntry } from '@/components/common/ContextMenu'
import { MENU_PRIORITY } from '@/lib/contextMenuPriority'
import Tag from '@/components/tasks/Tag'
import CreateTagDialog from '@/components/tasks/CreateTagDialog'
import { useAppLayout } from '@/hooks/useAppLayout'
import { addTagToTask, changeTaskStatus, deleteTagFromTask, deleteTask, updateTask } from '@/api/tasksApi'
import { getProjectById, getTasksInProject } from '@/api/projectApis'
import { deleteTag, getAllTags, updateTag } from '@/api/tagApis'
import { errorMessage } from '@/api/client'
import { TaskPriority, TaskStatus, taskPriorityLabels, taskStatusLabels } from '@/types/enums'
import type { ProjectResponse } from '@/types/project'
import type { TaskResponse, Task as TaskType, UpdateTaskRequest } from '@/types/task'
import type { TagResponse } from '@/types/tag'

type BadgeVariant = React.ComponentProps<typeof Badge>['variant']

const COLUMNS: { status: TaskStatus; variant: BadgeVariant; done?: boolean }[] = [
  { status: TaskStatus.Todo, variant: 'secondary' },
  { status: TaskStatus.InProgress, variant: 'default' },
  { status: TaskStatus.Done, variant: 'outline', done: true },
]

// When only two columns fit (sm–lg), Done goes under whichever of To do / In progress has fewer
// tasks, and the other one spans both rows, so neither side is left with a gap.
// (Full class names spelled out so Tailwind finds them.)
const TWO_COLUMN_PLACES = {
  doneLeft: {
    [TaskStatus.Todo]: '',
    [TaskStatus.InProgress]: 'sm:row-span-2 lg:row-span-1',
    [TaskStatus.Done]: 'sm:col-start-1 lg:col-start-auto',
  },
  doneRight: {
    [TaskStatus.Todo]: 'sm:row-span-2 lg:row-span-1',
    [TaskStatus.InProgress]: '',
    [TaskStatus.Done]: 'sm:col-start-2 lg:col-start-auto',
  },
} satisfies Record<string, Record<TaskStatus, string>>

const STATUS_ICONS: Record<TaskStatus, LucideIcon> = {
  [TaskStatus.Todo]: Circle,
  [TaskStatus.InProgress]: CircleDot,
  [TaskStatus.Done]: CircleCheck,
}

const PRIORITY_ICONS: Record<TaskPriority, LucideIcon> = {
  [TaskPriority.Low]: ArrowDown,
  [TaskPriority.Medium]: ArrowRight,
  [TaskPriority.High]: ArrowUp,
}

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
      return tag ? [{ id: tag.id, name: tag.name, color: tag.color }] : []
    }),
    comments: [],
    expiresAt: t.expiresAt ?? undefined,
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

  // Ticks every 30 s: keeps the "Deletes in …" countdowns current and hides done tasks whose
  // timeout ran out while the board is open (the server already leaves them out of new fetches).
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 30_000)
    return () => window.clearInterval(id)
  }, [])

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

  // ── Right-click actions ─────────────────────────────────
  const [renamingId, setRenamingId] = useState<number | null>(null)
  // Tag being renamed, and on which card (the text field appears only on the card you right-clicked)
  const [renamingTag, setRenamingTag] = useState<{ taskId: number; tagId: number } | null>(null)
  const [deletingTag, setDeletingTag] = useState<TagResponse | null>(null)
  const [tagFilter, setTagFilter] = useState<number | null>(null)
  const [tagFor, setTagFor] = useState<TaskResponse | null>(null)   // "New tag…" from a task's menu
  const [actionError, setActionError] = useState<string | null>(null)

  const replaceTask = (saved: TaskResponse) =>
    setData(d => d && { ...d, tasks: d.tasks.map(t => (t.id === saved.id ? saved : t)) })

  // Quick actions have no form to show errors in: they go to a banner under the header
  const run = (action: () => Promise<void>) => {
    setActionError(null)
    action().catch(e => setActionError(errorMessage(e)))
  }

  // PUT needs every field: start from the task as it is and change only what's given
  const updateFields = (t: TaskResponse, changes: Partial<UpdateTaskRequest>) =>
    run(async () => replaceTask(await updateTask(t.id, {
      name: t.name,
      description: t.description ?? '',
      status: t.status,
      priority: t.priority,
      dueDate: t.dueDate ?? null,
      tagIds: t.tagIds,
      ...changes,
    })))

  const setTaskTags = (taskId: number, change: (ids: number[]) => number[]) =>
    setData(d => d && { ...d, tasks: d.tasks.map(t => (t.id === taskId ? { ...t, tagIds: change(t.tagIds) } : t)) })

  const addTag = (t: TaskResponse, tagId: number) =>
    run(async () => {
      await addTagToTask(t.id, tagId)
      setTaskTags(t.id, ids => [...ids, tagId])
    })

  const removeTag = (taskId: number, tagId: number) =>
    run(async () => {
      await deleteTagFromTask(taskId, tagId)
      setTaskTags(taskId, ids => ids.filter(id => id !== tagId))
    })

  const confirmDeleteTag = async () => {
    const tag = deletingTag!
    await deleteTag(tag.id)
    setData(d => d && {
      ...d,
      tags: d.tags.filter(x => x.id !== tag.id),
      tasks: d.tasks.map(t => ({ ...t, tagIds: t.tagIds.filter(id => id !== tag.id) })),
    })
    if (tagFilter === tag.id) setTagFilter(null)
    setDeletingTag(null)
  }

  const taskMenu = (t: TaskResponse): ContextMenuEntry[] => {
    const freeTags = (data?.tags ?? []).filter(tag => !t.tagIds.includes(tag.id))
    return [
      { label: 'Rename', icon: TextCursorInput, onSelect: () => setRenamingId(t.id) },
      { label: 'Edit…', icon: Pencil, onSelect: () => setDialog({ mode: 'edit', task: t }) },
      { separator: true },
      {
        heading: 'Status',
        items: COLUMNS.map(c => ({
          label: taskStatusLabels[c.status],
          icon: STATUS_ICONS[c.status],
          checked: t.status === c.status,
          onSelect: () => {
            if (t.status !== c.status) run(async () => replaceTask(await changeTaskStatus(t.id, c.status)))
          },
        })),
      },
      {
        heading: 'Priority',
        items: Object.values(TaskPriority).map(p => ({
          label: taskPriorityLabels[p],
          icon: PRIORITY_ICONS[p],
          checked: t.priority === p,
          onSelect: () => { if (t.priority !== p) updateFields(t, { priority: p }) },
        })),
      },
      {
        submenu: 'Add tag',
        icon: Tags,
        items: [
          ...freeTags.map(tag => ({ label: tag.name, swatch: tag.color, onSelect: () => addTag(t, tag.id) })),
          { label: 'New tag…', icon: Plus, onSelect: () => setTagFor(t) },
        ],
      },
      { separator: true },
      { label: 'Delete task…', icon: Trash2, destructive: true, onSelect: () => setDeleting(t) },
    ]
  }

  // Tags are shared, so the new name shows on every card that has the tag
  const renameTag = (tagId: number, name: string) =>
    run(async () => {
      const saved = await updateTag(tagId, { name })
      setData(d => d && { ...d, tags: d.tags.map(x => (x.id === saved.id ? saved : x)) })
    })

  const tagMenu = (t: TaskResponse) => (cardTag: { id?: number; name: string }): ContextMenuEntry[] => {
    const tag = cardTag.id !== undefined ? tagsById.get(cardTag.id) : undefined
    if (!tag) return []
    return [
      { label: 'Rename tag', icon: TextCursorInput, onSelect: () => setRenamingTag({ taskId: t.id, tagId: tag.id }) },
      { label: 'Remove from this task', icon: X, onSelect: () => removeTag(t.id, tag.id) },
      tagFilter === tag.id
        ? { label: 'Show all tasks', icon: FilterX, onSelect: () => setTagFilter(null) }
        : { label: `Show only “${tag.name}”`, icon: Filter, onSelect: () => setTagFilter(tag.id) },
      { separator: true },
      { label: 'Delete tag everywhere…', icon: Trash2, destructive: true, onSelect: () => setDeletingTag(tag) },
    ]
  }

  // ── Drag and drop ───────────────────────────────────────
  // Onto another column: status changes. Onto a project in the sidebar: see AppLayout.
  const [drag, setDrag] = useState<{ task: TaskResponse; start: { x: number; y: number } } | null>(null)
  const [overColumn, setOverColumn] = useState<TaskStatus | null>(null)
  const cardDragProps = (t: TaskResponse) => ({
    onDragStart: (e: React.DragEvent) => {
      const start = { x: e.clientX, y: e.clientY }
      startTaskDrag(e, { taskId: t.id, projectId }, () => setDrag({ task: t, start }))
    },
    onDragEnd: () => endDrag(),
  })

  const endDrag = () => {
    endTaskDrag()
    setDrag(null)
    setOverColumn(null)
  }

  const columnDropProps = (status: TaskStatus) =>
    taskDropTarget(
      d => d.projectId === projectId && data?.tasks.find(t => t.id === d.taskId)?.status !== status,
      d => {
        endDrag()   // the card moves to another column and remounts, so its dragend may never arrive
        const task = data?.tasks.find(t => t.id === d.taskId)
        if (!task) return
        // Move it right away; put it back if the server says no
        replaceTask({ ...task, status })
        setActionError(null)
        changeTaskStatus(task.id, status)
          .then(replaceTask)
          .catch(e => { replaceTask(task); setActionError(errorMessage(e)) })
      },
      over => setOverColumn(over ? status : c => (c === status ? null : c)),
    )

  const columnMenu = (status: TaskStatus): ContextMenuEntry[] => [
    { label: `New task in “${taskStatusLabels[status]}”`, icon: Plus, onSelect: () => newTask(status) },
  ]

  useEffect(() => {
    let cancelled = false   // ignore a response that arrives after unmount
    Promise.all([getProjectById(projectId), getTasksInProject(projectId), getAllTags()])
      .then(([project, tasks, tags]) => { if (!cancelled) setData({ project, tasks, tags }) })
      .catch(e => { if (!cancelled) setError(errorMessage(e)) })
    return () => { cancelled = true }
  }, [projectId, attempt, projectsVersion])   // projectsVersion: refetch after the project was edited in the sidebar

  // (no useMemo: the React Compiler memoizes these)
  const tagsById = new Map(data?.tags.map(t => [t.id, t]))

  // Everything still on the board: not done, or done with time left (or no timeout)
  const liveTasks = (data?.tasks ?? []).filter(t => !isExpired(t.expiresAt, now))

  const visibleTasks = (() => {
    const q = search.trim().toLowerCase()
    if (!data) return []
    return liveTasks.filter(t =>
      (tagFilter === null || t.tagIds.includes(tagFilter)) &&
      (!q || t.name.toLowerCase().includes(q) || (t.description ?? '').toLowerCase().includes(q)))
  })()

  const countOf = (status: TaskStatus) => visibleTasks.filter(t => t.status === status).length
  const places = countOf(TaskStatus.Todo) <= countOf(TaskStatus.InProgress)
    ? TWO_COLUMN_PLACES.doneLeft
    : TWO_COLUMN_PLACES.doneRight

  return (
    // Large screens: exactly one screen tall, and each column scrolls on its own.
    // Smaller screens: the page grows and scrolls as a whole.
    <div className="flex min-h-svh flex-col lg:h-svh">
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
              {liveTasks.length} {liveTasks.length === 1 ? 'task' : 'tasks'}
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

      {(tagFilter !== null || actionError) && (
        <div className="flex flex-wrap items-center gap-2 border-b px-6 py-2 text-sm">
          {tagFilter !== null && tagsById.get(tagFilter) && (
            <span className="inline-flex items-center gap-1.5 text-muted-foreground">
              Showing only
              <Tag name={tagsById.get(tagFilter)!.name} color={tagsById.get(tagFilter)!.color} />
              <Button variant="ghost" size="icon-xs" onPress={() => setTagFilter(null)} aria-label="Show all tasks">
                <X />
              </Button>
            </span>
          )}
          {actionError && (
            <span className="ml-auto inline-flex items-center gap-1.5 text-destructive">
              {actionError}
              <Button variant="ghost" size="icon-xs" onPress={() => setActionError(null)} aria-label="Dismiss">
                <X />
              </Button>
            </span>
          )}
        </div>
      )}

      {error ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
          <p className="text-sm text-destructive">Couldn't load this project: {error}</p>
          <Button variant="outline" onClick={retry}>
            <RotateCw /> Retry
          </Button>
        </div>
      ) : (
        // lg: one row exactly as tall as the space left, so columns can be capped to it
        <div className="grid flex-1 grid-cols-1 items-start gap-4 p-6 sm:grid-cols-2 lg:min-h-0 lg:grid-cols-3 lg:grid-rows-[minmax(0,1fr)]">
          {COLUMNS.map(column => {
            const tasks = visibleTasks.filter(t => t.status === column.status)
            return (
              <ContextMenu
                key={column.status}
                items={() => columnMenu(column.status)}
                disabled={!data}
                priority={MENU_PRIORITY.column}
                wrapperProps={columnDropProps(column.status)}
                className={cn(places[column.status], 'lg:flex lg:max-h-full lg:min-h-0 lg:flex-col')}
              >
              <section
                className={cn(
                  'flex flex-col gap-3 rounded-xl bg-muted/50 p-3 transition-colors lg:min-h-0',
                  overColumn === column.status && 'bg-primary/10 ring-2 ring-primary/50',
                )}
              >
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

                {/* The cards scroll here on large screens; the column header stays put.
                    Small padding so the cards' shadows aren't clipped by the scroll area. */}
                <div className="-m-1 flex flex-col gap-3 p-1 lg:min-h-0 lg:overflow-y-auto">
                {!data &&
                  Array.from({ length: 2 }, (_, i) => <Skeleton key={i} className="h-28 rounded-xl" />)}

                {data && tasks.length === 0 && (
                  <p className="px-1 py-4 text-center text-xs text-muted-foreground">
                    {search || tagFilter !== null ? 'No matching tasks' : 'Nothing here'}
                  </p>
                )}

                {tasks.map(t => (
                  <Task
                    key={t.id}
                    task={toCardTask(t, tagsById)}
                    onEdit={() => setDialog({ mode: 'edit', task: t })}
                    onDelete={() => setDeleting(t)}
                    menu={() => taskMenu(t)}
                    tagMenu={tagMenu(t)}
                    renaming={renamingId === t.id}
                    renamingTagId={renamingTag?.taskId === t.id ? renamingTag.tagId : null}
                    onTagRename={(tag, name) => { setRenamingTag(null); if (tag.id !== undefined) renameTag(tag.id, name) }}
                    onTagRenameCancel={() => setRenamingTag(null)}
                    onRename={name => { setRenamingId(null); updateFields(t, { name }) }}
                    onRenameCancel={() => setRenamingId(null)}
                    dragProps={cardDragProps(t)}
                    dragging={drag?.task.id === t.id}
                    now={now}
                    size="sm"
                    className="shadow-sm"
                  />
                ))}
                </div>
              </section>
              </ContextMenu>
            )
          })}
        </div>
      )}

      {drag && (
        <TaskDragPreview
          name={drag.task.name}
          status={drag.task.status}
          priority={drag.task.priority}
          start={drag.start}
        />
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
      <ConfirmDialog
        isOpen={deletingTag !== null}
        title="Delete tag?"
        description={
          <>
            <strong className="text-foreground">{deletingTag?.name}</strong> will be removed from every task
            that has it, in all projects. Tags are shared, so this affects other users too. This can't be undone.
          </>
        }
        confirmLabel="Delete tag"
        onConfirm={confirmDeleteTag}
        onClose={() => setDeletingTag(null)}
      />
      {/* "New tag…" from a task's menu: create it, then put it on that task */}
      <CreateTagDialog
        isOpen={tagFor !== null}
        onClose={() => setTagFor(null)}
        onCreated={tag => {
          const task = tagFor!
          setTagFor(null)
          setData(d => d && { ...d, tags: [...d.tags, tag] })
          addTag(task, tag.id)
        }}
      />
    </div>
  )
}
