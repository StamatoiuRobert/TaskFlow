import type React from 'react'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router'
import {
  ArrowDown, ArrowDownWideNarrow, ArrowLeft, ArrowUpNarrowWide, ArrowRight, ArrowUp, Circle, CircleCheck, CircleDot, Filter, FilterX, Pencil, Plus,
  CircleCheckBig, ListFilterPlus, RotateCw, Search, Tags, TextCursorInput, Trash2, X, type LucideIcon,
} from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { Tooltip, TooltipTrigger } from '@/components/ui/tooltip'
import { SidebarTrigger } from '@/components/ui/sidebar'
import Task from '@/components/tasks/Task'
import SearchResults from '@/components/tasks/SearchResults'
import TagFilterPopover, { ModeSwitch, type TagMode } from '@/components/tasks/TagFilterPopover'
import TaskDragPreview from '@/components/tasks/TaskDragPreview'
import { endTaskDrag, startTaskDrag, taskDropTarget } from '@/lib/taskDrag'
import { columnDropTarget, endColumnDrag, mergeDropProps, startColumnDrag } from '@/lib/columnDrag'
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

// A board column: one per status, plus "completed" (done tasks whose timeout ran out), shown on demand
type ColumnKey = TaskStatus | 'completed'

// Visual position of each column on phones and large screens (full class names, so Tailwind finds them)
const ORDER = ['order-1', 'order-2', 'order-3', 'order-4']

/**
 * Two-column screens (sm–lg): each column, in order, goes under whichever side has fewer tasks so
 * far (ties left), so neither side is left with a big gap. Returns the column indexes per side.
 */
function packIntoTwo(counts: number[]): [number[], number[]] {
  const sides: [number[], number[]] = [[], []]
  const totals = [0, 0]
  counts.forEach((n, i) => {
    const side = totals[1] < totals[0] ? 1 : 0
    sides[side].push(i)
    totals[side] += n + 1   // +1: an empty column still takes up some room
  })
  return sides
}

const SHOW_COMPLETED_KEY = 'showCompleted'   // localStorage: '1' when the Completed column is shown

// Column order, the same on every board; dragged by the column headers. localStorage, as JSON.
const COLUMN_ORDER_KEY = 'columnOrder'
const DEFAULT_ORDER: ColumnKey[] = [...COLUMNS.map(c => c.status), 'completed']

/** The saved order, if it still lists every column exactly once; otherwise the default. */
function loadColumnOrder(): ColumnKey[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(COLUMN_ORDER_KEY) ?? 'null')
    if (Array.isArray(saved) && saved.length === DEFAULT_ORDER.length &&
        DEFAULT_ORDER.every(k => saved.includes(k))) return saved as ColumnKey[]
  } catch { /* not JSON: use the default */ }
  return DEFAULT_ORDER
}

// lg and up the columns sit in a row (move left/right); below that they stack (move up/down)
const WIDE_QUERY = '(min-width: 64rem)'
function subscribeWide(onChange: () => void) {
  const mql = window.matchMedia(WIDE_QUERY)
  mql.addEventListener('change', onChange)
  return () => mql.removeEventListener('change', onChange)
}
// Direction of the next "sort by task count": most tasks first, or fewest first. localStorage.
const SORT_DIR_KEY = 'columnSortDir'
type SortDir = 'desc' | 'asc'

const useIsWide = () => useSyncExternalStore(subscribeWide, () => window.matchMedia(WIDE_QUERY).matches, () => true)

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

const SCOPE_KEY = 'searchScope'   // localStorage: 'all' or 'project'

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
  // Where the search box looks: every project (default) or this board only. Remembered.
  const [scope, setScope] = useState<'all' | 'project'>(
    () => (localStorage.getItem(SCOPE_KEY) === 'project' ? 'project' : 'all'))
  const changeScope = (s: 'all' | 'project') => {
    setScope(s)
    localStorage.setItem(SCOPE_KEY, s)
  }
  const searchInput = useRef<HTMLInputElement>(null)
  const navigate = useNavigate()
  // Set when we got here by clicking a search result in another project (see the load below)
  const location = useLocation()
  const [openTaskId] = useState<number | undefined>(
    () => (location.state as { openTaskId?: number } | null)?.openTaskId)

  // "/" anywhere (outside a text field) jumps to the search box
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement
      if (e.key !== '/' || e.ctrlKey || e.metaKey || el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) return
      e.preventDefault()
      searchInput.current?.focus()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  const [dialog, setDialog] = useState<TaskDialogTarget>(null)
  const [deleting, setDeleting] = useState<TaskResponse | null>(null)
  const { reloadProjects, projectsVersion, projects } = useAppLayout()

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
  // Tag filter: tasks with any (or all) of these tags; empty = no filter
  const [tagFilter, setTagFilter] = useState<number[]>([])
  const [tagMode, setTagMode] = useState<TagMode>('any')
  const toggleTagFilter = (tagId: number) =>
    setTagFilter(f => (f.includes(tagId) ? f.filter(id => id !== tagId) : [...f, tagId]))
  const hasFilterTags = (ids: number[]) =>
    tagFilter.length === 0 ||
    (tagMode === 'any' ? tagFilter.some(id => ids.includes(id)) : tagFilter.every(id => ids.includes(id)))
  // The Completed column (done tasks whose timeout ran out): off by default, remembered
  const [showCompleted, setShowCompleted] = useState(() => localStorage.getItem(SHOW_COMPLETED_KEY) === '1')
  const toggleCompleted = (on: boolean) => {
    setShowCompleted(on)
    localStorage.setItem(SHOW_COMPLETED_KEY, on ? '1' : '0')
  }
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
    setTagFilter(f => f.filter(id => id !== tag.id))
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
            if (t.status !== c.status || isExpired(t.expiresAt, now)) run(async () => replaceTask(await changeTaskStatus(t.id, c.status)))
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
      tagFilter.length === 1 && tagFilter[0] === tag.id
        ? { label: 'Show all tasks', icon: FilterX, onSelect: () => setTagFilter([]) }
        : { label: `Show only “${tag.name}”`, icon: Filter, onSelect: () => setTagFilter([tag.id]) },
      tagFilter.includes(tag.id)
        ? { label: 'Remove from filter', icon: FilterX, onSelect: () => toggleTagFilter(tag.id) }
        : { label: 'Add to filter', icon: ListFilterPlus, onSelect: () => toggleTagFilter(tag.id) },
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
      // Another status, or a completed task coming back (even into Done: that restarts its countdown)
      d => {
        const task = data?.tasks.find(t => t.id === d.taskId)
        return d.projectId === projectId && !!task && (task.status !== status || isExpired(task.expiresAt, now))
      },
      d => {
        endDrag()   // the card moves to another column and remounts, so its dragend may never arrive
        const task = data?.tasks.find(t => t.id === d.taskId)
        if (!task) return
        // Move it right away (out of Completed too); put it back if the server says no
        replaceTask({ ...task, status, expiresAt: null })
        setActionError(null)
        changeTaskStatus(task.id, status)
          .then(replaceTask)
          .catch(e => { replaceTask(task); setActionError(errorMessage(e)) })
      },
      over => setOverColumn(over ? status : c => (c === status ? null : c)),
    )

  // ── Column order ────────────────────────────────────────
  // Drag a column by its header onto another column to take its place, or use Move in its menu.
  const [columnOrder, setColumnOrder] = useState<ColumnKey[]>(loadColumnOrder)
  const [announcement, setAnnouncement] = useState('')   // read out by screen readers
  const saveColumnOrder = (order: ColumnKey[]) => {
    setColumnOrder(order)
    localStorage.setItem(COLUMN_ORDER_KEY, JSON.stringify(order))
  }
  const columnLabel = (key: ColumnKey) => (key === 'completed' ? 'Completed' : taskStatusLabels[key])

  /** Puts `key` where `target` is now (the others shift along). A hidden Completed keeps its place. */
  const moveColumn = (key: ColumnKey, target: ColumnKey) => {
    if (key === target) return
    const order = columnOrder.filter(k => k !== key)
    const to = columnOrder.indexOf(target)
    order.splice(to, 0, key)
    saveColumnOrder(order)
    setAnnouncement(`${columnLabel(key)} moved to position ${order.indexOf(key) + 1}`)
  }

  const [draggingColumn, setDraggingColumn] = useState<ColumnKey | null>(null)
  const [columnOver, setColumnOver] = useState<ColumnKey | null>(null)
  // Whether the last pointer-down on a column was on its header: only the header starts a drag
  const grabbedHeader = useRef(false)

  const endColumnDragging = () => {
    endColumnDrag()
    setDraggingColumn(null)
    setColumnOver(null)
  }

  const columnDragProps = (key: ColumnKey) => ({
    // Off while a name is being edited on a card: a draggable parent gets in the way of selecting text
    draggable: renamingId === null && renamingTag === null,
    onDragStart: (e: React.DragEvent) => {
      if (e.target !== e.currentTarget) return   // a task card inside is being dragged
      if (!grabbedHeader.current) { e.preventDefault(); return }
      startColumnDrag(e, key, e.currentTarget.querySelector('[data-column-header]'), () => setDraggingColumn(key))
    },
    onDragEnd: (e: React.DragEvent) => { if (e.target === e.currentTarget) endColumnDragging() },
  })

  const columnReorderProps = (key: ColumnKey) =>
    columnDropTarget(
      key,
      dragged => {
        endColumnDragging()   // the column may move to the other stack and remount: its dragend may never arrive
        moveColumn(dragged as ColumnKey, key)
      },
      over => setColumnOver(over ? key : c => (c === key ? null : c)),
    )

  const isWide = useIsWide()

  // One-time sort of the shown columns by how many tasks they show (as in their headers, so the
  // search and tag filter count). Stable, so ties keep their order; a hidden Completed keeps its
  // place. Each click flips the direction for the next one.
  const [sortDir, setSortDir] = useState<SortDir>(() => (localStorage.getItem(SORT_DIR_KEY) === 'asc' ? 'asc' : 'desc'))
  const sortByCount = (shown: ColumnKey[], count: (key: ColumnKey) => number) => {
    const sign = sortDir === 'desc' ? -1 : 1
    const sorted = [...shown].sort((a, b) => sign * (count(a) - count(b)))
    let next = 0
    saveColumnOrder(columnOrder.map(k => (shown.includes(k) ? sorted[next++] : k)))
    setAnnouncement(`Columns sorted: ${sortDir === 'desc' ? 'most' : 'fewest'} tasks first`)
    const flipped = sortDir === 'desc' ? 'asc' : 'desc'
    setSortDir(flipped)
    localStorage.setItem(SORT_DIR_KEY, flipped)
  }
  const sortLabel = `Sort columns by task count, ${sortDir === 'desc' ? 'most' : 'fewest'} first`

  const columnMenu = (key: ColumnKey, shown: ColumnKey[]): ContextMenuEntry[] => {
    const i = shown.indexOf(key)
    return [
      ...(key === 'completed' ? [] : [
        { label: `New task in “${taskStatusLabels[key]}”`, icon: Plus, onSelect: () => newTask(key) },
        { separator: true as const },
      ]),
      {
        label: isWide ? 'Move left' : 'Move up',
        icon: isWide ? ArrowLeft : ArrowUp,
        disabled: i <= 0,
        onSelect: () => moveColumn(key, shown[i - 1]),
      },
      {
        label: isWide ? 'Move right' : 'Move down',
        icon: isWide ? ArrowRight : ArrowDown,
        disabled: i >= shown.length - 1,
        onSelect: () => moveColumn(key, shown[i + 1]),
      },
    ]
  }

  useEffect(() => {
    let cancelled = false   // ignore a response that arrives after unmount
    Promise.all([getProjectById(projectId), getTasksInProject(projectId, { includeCompleted: true }), getAllTags()])
      .then(([project, tasks, tags]) => {
        if (cancelled) return
        setData({ project, tasks, tags })
        // Arrived from a search result in another project: open that task right away
        const open = openTaskId !== undefined ? tasks.find(t => t.id === openTaskId) : undefined
        if (open) {
          setDialog({ mode: 'edit', task: open })
          navigate('.', { replace: true, state: null })   // so a reload doesn't open it again
        }
      })
      .catch(e => { if (!cancelled) setError(errorMessage(e)) })
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- openTaskId/navigate: only for the first load
  }, [projectId, attempt, projectsVersion])   // projectsVersion: refetch after the project was edited in the sidebar

  // (no useMemo: the React Compiler memoizes these)
  const tagsById = new Map(data?.tags.map(t => [t.id, t]))

  // Everything still on the board: not done, or done with time left (or no timeout)
  const liveTasks = (data?.tasks ?? []).filter(t => !isExpired(t.expiresAt, now))

  // Search: "All projects" shows server results instead of the board; "This project" filters the board
  const searchingAll = scope === 'all' && search.trim() !== ''

  const openSearchResult = (task: TaskResponse) => {
    if (task.projectId === projectId) {
      setSearch('')
      setDialog({ mode: 'edit', task: data?.tasks.find(t => t.id === task.id) ?? task })
    } else {
      navigate(`/projects/${task.projectId}`, { state: { openTaskId: task.id } })
    }
  }

  // The board's own search ("This project") and tag filter, for live and completed tasks alike
  const matches = (t: TaskResponse) => {
    const q = scope === 'project' ? search.trim().toLowerCase() : ''
    return hasFilterTags(t.tagIds) &&
      (!q || t.name.toLowerCase().includes(q) || (t.description ?? '').toLowerCase().includes(q))
  }
  const visibleTasks = liveTasks.filter(matches)
  // Done tasks whose timeout ran out, most recently completed first
  const completedTasks = (data?.tasks ?? [])
    .filter(t => isExpired(t.expiresAt, now) && matches(t))
    .sort((a, b) => Date.parse(b.expiresAt!) - Date.parse(a.expiresAt!))

  const shownColumns = columnOrder.filter(k => k !== 'completed' || showCompleted)
  const tasksIn = (key: ColumnKey) =>
    key === 'completed' ? completedTasks : visibleTasks.filter(t => t.status === key)
  const sides = packIntoTwo(shownColumns.map(k => tasksIn(k).length))

  const renderColumn = (key: ColumnKey, index: number) => {
    const completed = key === 'completed'
    const status = completed ? null : key
    const column = COLUMNS.find(c => c.status === key)
    const label = status === null ? 'Completed' : taskStatusLabels[status]
    const tasks = tasksIn(key)
    // Another column hovering here: it lands before this one when it comes from further along
    const reorderTarget = columnOver === key && draggingColumn !== null
    const landsBefore = shownColumns.indexOf(draggingColumn ?? key) > index
    return (
      <ContextMenu
        key={key}
        items={() => columnMenu(key, shownColumns)}
        disabled={!data}
        priority={MENU_PRIORITY.column}
        wrapperProps={{
          ...columnDragProps(key),
          // Completed takes no task drops: a task gets there only by its timeout running out
          ...mergeDropProps(status === null ? undefined : columnDropProps(status), columnReorderProps(key)),
        }}
        className={cn(ORDER[index], 'relative lg:flex lg:max-h-full lg:min-h-0 lg:flex-col')}
      >
      {/* Where the dragged column will land: in the gap above/below (or left/right of) this one */}
      {reorderTarget && (
        <div
          aria-hidden
          className={cn(
            'pointer-events-none absolute inset-x-0 h-1 rounded-full bg-primary lg:inset-x-auto lg:inset-y-0 lg:h-auto lg:w-1',
            landsBefore
              ? '-top-2.5 lg:top-0 lg:-left-2.5'
              : '-bottom-2.5 lg:bottom-0 lg:-right-2.5',
          )}
        />
      )}
      <section
        onPointerDown={e => { grabbedHeader.current = !!(e.target as Element).closest('[data-column-header]') }}
        className={cn(
          'flex flex-col gap-3 rounded-xl bg-muted/50 p-3 transition-[background-color,opacity,box-shadow] lg:min-h-0',
          status !== null && overColumn === status && 'bg-primary/10 ring-2 ring-primary/50',
          reorderTarget && 'ring-2 ring-primary/50',
          draggingColumn === key && 'opacity-50',
          completed && 'border border-dashed',
        )}
      >
        <div data-column-header className="flex cursor-grab items-center gap-2 px-1 active:cursor-grabbing">
          <Badge variant={column?.variant ?? 'outline'}>
            {column?.done && <CircleCheck />}
            {completed && <CircleCheckBig />}
            {label}
          </Badge>
          {data && <span className="text-xs text-muted-foreground">{tasks.length}</span>}
          {data && status !== null && (
            <Button
              variant="ghost"
              size="icon-xs"
              className="ml-auto"
              onPress={() => newTask(status)}
              aria-label={`New task in ${label}`}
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
            {search || tagFilter.length > 0
              ? 'No matching tasks'
              : completed ? 'Done tasks land here when their timeout runs out' : 'Nothing here'}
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
            className={cn('shadow-sm', completed && 'opacity-75 transition-opacity hover:opacity-100')}
          />
        ))}
        </div>
      </section>
      </ContextMenu>
    )
  }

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

        <div className="ml-auto flex w-full items-center gap-2 sm:w-auto">
          <div className="relative flex-1 sm:w-64 sm:flex-none">
            <Search className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              ref={searchInput}
              placeholder={scope === 'all' ? 'Search all projects…' : 'Search this project…'}
              aria-label="Search tasks"
              className="pr-8 pl-8"
              value={search}
              onChange={e => setSearch(e.target.value)}
              onKeyDown={e => { if (e.key === 'Escape') { setSearch(''); e.currentTarget.blur() } }}
            />
            {search ? (
              <Button
                variant="ghost"
                size="icon-xs"
                className="absolute top-1/2 right-1.5 -translate-y-1/2"
                onPress={() => { setSearch(''); searchInput.current?.focus() }}
                aria-label="Clear search"
              >
                <X />
              </Button>
            ) : (
              <kbd className="pointer-events-none absolute top-1/2 right-2 -translate-y-1/2 rounded border px-1.5 text-[10px] text-muted-foreground">
                /
              </kbd>
            )}
          </div>
          {/* Where to search: every project (default) or only this board */}
          <div role="radiogroup" aria-label="Search in" className="flex shrink-0 rounded-lg border p-0.5">
            {(['all', 'project'] as const).map(s => (
              <button
                key={s}
                type="button"
                role="radio"
                aria-checked={scope === s}
                onClick={() => changeScope(s)}
                className={cn(
                  'rounded-md px-2 py-1 text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  scope === s ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {s === 'all' ? 'All projects' : 'This project'}
              </button>
            ))}
          </div>
        </div>
        <TagFilterPopover
          tags={data?.tags ?? []}
          selected={tagFilter}
          mode={tagMode}
          onToggle={toggleTagFilter}
          onModeChange={setTagMode}
          onClear={() => setTagFilter([])}
          isDisabled={!data}
        />
        {/* Fourth column with the done tasks whose timeout ran out */}
        <label className="flex shrink-0 cursor-pointer items-center gap-1.5 text-xs font-medium text-muted-foreground select-none hover:text-foreground">
          <input
            type="checkbox"
            checked={showCompleted}
            onChange={e => toggleCompleted(e.target.checked)}
            className="size-3.5 accent-primary"
          />
          Show completed
        </label>
        <TooltipTrigger delay={300}>
          <Button
            variant="outline"
            onPress={() => sortByCount(shownColumns, k => tasksIn(k).length)}
            isDisabled={!data || searchingAll}
            aria-label={sortLabel}
          >
            {sortDir === 'desc' ? <ArrowDownWideNarrow /> : <ArrowUpNarrowWide />}
            <span className="max-sm:sr-only">Sort</span>
          </Button>
          <Tooltip>{sortLabel}</Tooltip>
        </TooltipTrigger>
        <Button onPress={() => newTask()} isDisabled={!data}>
          <Plus /> New task
        </Button>
      </header>

      {(tagFilter.length > 0 || actionError) && (
        <div className="flex flex-wrap items-center gap-2 border-b px-6 py-2 text-sm">
          {tagFilter.length > 0 && (
            <span className="inline-flex flex-wrap items-center gap-1.5 text-muted-foreground">
              Showing tasks with
              {tagFilter.length > 1 && <ModeSwitch mode={tagMode} onChange={setTagMode} />}
              {tagFilter.length > 1 && 'of'}
              {tagFilter.map(id => {
                const tag = tagsById.get(id)
                return tag && (
                  <span key={id} className="inline-flex items-center">
                    <Tag name={tag.name} color={tag.color} />
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      onPress={() => toggleTagFilter(id)}
                      aria-label={`Stop filtering by ${tag.name}`}
                    >
                      <X />
                    </Button>
                  </span>
                )
              })}
              <Button variant="link" size="sm" className="h-auto p-0 text-xs" onPress={() => setTagFilter([])}>
                Clear all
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
      ) : searchingAll ? (
        <div className="flex-1 lg:min-h-0 lg:overflow-y-auto">
          <SearchResults query={search} projects={projects} tagsById={tagsById} onOpen={openSearchResult} now={now} matchesTags={hasFilterTags} />
        </div>
      ) : (
        // Phones and lg: the columns are direct grid items, in status order (order-N).
        // sm–lg: two side-by-side stacks, packed so neither side has a big gap (packIntoTwo).
        // lg: one row exactly as tall as the space left, so columns can be capped to it.
        <div
          className={cn(
            'grid flex-1 grid-cols-1 items-start gap-4 p-6 sm:grid-cols-2 lg:min-h-0 lg:grid-rows-[minmax(0,1fr)]',
            showCompleted ? 'lg:grid-cols-4' : 'lg:grid-cols-3',
          )}
        >
          {sides.map((side, s) => (
            <div key={s} className="contents sm:flex sm:min-w-0 sm:flex-col sm:gap-4 lg:contents">
              {side.map(i => renderColumn(shownColumns[i], i))}
            </div>
          ))}
        </div>
      )}

      <p aria-live="polite" className="sr-only">{announcement}</p>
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
