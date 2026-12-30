import type React from 'react'
import { useEffect, useState } from 'react'
import { Outlet, useHref, useMatch, useNavigate } from 'react-router'
import { Link as AriaLink, RouterProvider as AriaRouterProvider } from 'react-aria-components'
import { FolderOpen, LogOut, Pencil, Plus, RotateCw, TextCursorInput, Trash2 } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupAction,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSkeleton,
  SidebarProvider,
  SidebarRail,
} from '@/components/ui/sidebar'
import { useProjects } from '@/hooks/useProjects'
import type { AppLayoutContext } from '@/hooks/useAppLayout'
import { deleteProject, getTasksInProject, updateProject } from '@/api/projectApis'
import { ApiError, errorMessage } from '@/api/client'
import ContextMenu, { type ContextMenuEntry } from '@/components/common/ContextMenu'
import { MENU_PRIORITY } from '@/lib/contextMenuPriority'
import { taskDropTarget } from '@/lib/taskDrag'
import { cn } from '@/lib/utils'
import { moveTaskToProject } from '@/api/tasksApi'
import InlineRename from '@/components/common/InlineRename'
import EditProjectDialog from '@/components/projects/EditProjectDialog'
import ConfirmDialog from '@/components/common/ConfirmDialog'
import ThemeToggle from '@/components/common/ThemeToggle'
import { Logo, LogoMark } from '@/components/brand/Logo'
import DueReminderToasts from '@/components/common/DueReminderToasts'
import { useDueReminders } from '@/hooks/useDueReminders'
import { getValidStoredToken } from '@/lib/auth'
import type { ProjectResponse } from '@/types/project'
import type { UserResponse } from '@/types/user'
import { getCurrentUser, getCustomThemes } from '@/api/userApis'
import { adoptSavedTheme, parseThemeList, setCustomThemes } from '@/lib/theme'
import { useThemeSync } from '@/hooks/useTheme'
import { Skeleton } from '@/components/ui/skeleton'
import UserAvatar from '@/components/common/UserAvatar'
import FriendsGroup from '@/components/chat/FriendsGroup'
import { useFriends } from '@/hooks/useFriends'
import { startChat, stopChat } from '@/lib/chatConnection'

// Task count per project, for the badges. One request per project: fine for a handful of projects.
function useTaskCounts(projects: ProjectResponse[]) {
  const [counts, setCounts] = useState<Record<number, number>>({})

  useEffect(() => {
    let cancelled = false
    Promise.all(
      projects.map(p =>
        getTasksInProject(p.id)
          .then(tasks => [p.id, tasks.length] as const)
          .catch(() => null)),   // a failed count just shows no badge
    ).then(results => {
      if (cancelled) return
      setCounts(Object.fromEntries(results.filter(r => r !== null)))
    })
    return () => { cancelled = true }
  }, [projects])

  return counts
}

function ProjectsGroup({ projectsState, onChanged }: {
  projectsState: ReturnType<typeof useProjects>
  onChanged: () => void
}) {
  const { projects, loading, error, refetch } = projectsState
  const counts = useTaskCounts(projects)
  const match = useMatch('/projects/:projectId')
  const currentId = match ? Number(match.params.projectId) : null
  const navigate = useNavigate()

  const [editing, setEditing] = useState<ProjectResponse | 'new' | null>(null)
  const [deleting, setDeleting] = useState<ProjectResponse | null>(null)

  const confirmDelete = async () => {
    const project = deleting!
    await deleteProject(project.id)
    setDeleting(null)
    if (project.id === currentId) navigate('/')   // its board is gone
    onChanged()
  }

  // ── Right-click menu ────────────────────────────────────
  const [renamingId, setRenamingId] = useState<number | null>(null)
  const [renameError, setRenameError] = useState<{ id: number; message: string } | null>(null)

  const rename = async (project: ProjectResponse, name: string) => {
    setRenamingId(null)
    setRenameError(null)
    try {
      await updateProject(project.id, { name, description: project.description, color: project.color })
      onChanged()
    } catch (err) {
      const message = err instanceof ApiError && err.status === 409
        ? 'You already have a project with this name'
        : errorMessage(err)
      setRenameError({ id: project.id, message })
    }
  }

  // ── Drop a dragged task card on a project: it moves there ──
  const [dropOverId, setDropOverId] = useState<number | null>(null)

  const projectDropProps = (project: ProjectResponse) =>
    taskDropTarget(
      d => d.projectId !== project.id,
      async d => {
        setRenameError(null)
        try {
          await moveTaskToProject(d.taskId, project.id)
          onChanged()   // counts change, and the open board refetches without the task
        } catch (err) {
          setRenameError({ id: project.id, message: `Couldn't move the task: ${errorMessage(err)}` })
        }
      },
      over => setDropOverId(id => (over ? project.id : id === project.id ? null : id)),
    )

  const projectMenu = (project: ProjectResponse): ContextMenuEntry[] => [
    { label: 'Open', icon: FolderOpen, onSelect: () => navigate(`/projects/${project.id}`) },
    { label: 'Rename', icon: TextCursorInput, onSelect: () => { setRenameError(null); setRenamingId(project.id) } },
    { label: 'Edit…', icon: Pencil, onSelect: () => setEditing(project) },
    { separator: true },
    { label: 'New project…', icon: Plus, onSelect: () => setEditing('new') },
    { separator: true },
    { label: 'Delete project…', icon: Trash2, destructive: true, onSelect: () => setDeleting(project) },
  ]

  return (
    <SidebarGroup>
      <SidebarGroupLabel>Projects</SidebarGroupLabel>
      <SidebarGroupAction type="button" onClick={() => setEditing('new')} aria-label="New project" title="New project">
        <Plus />
      </SidebarGroupAction>
      <SidebarGroupContent>
        <SidebarMenu>
          {loading &&
            Array.from({ length: 4 }).map((_, i) => (
              <SidebarMenuItem key={i}>
                <SidebarMenuSkeleton showIcon />
              </SidebarMenuItem>
            ))}

          {!loading && error && (
            <SidebarMenuItem>
              <SidebarMenuButton onClick={refetch} tooltip="Retry" className="text-destructive">
                <RotateCw />
                <span>Couldn't load projects. Retry</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          )}

          {!loading && !error && projects.length === 0 && (
            <p className="px-2 py-1.5 text-xs text-muted-foreground group-data-[collapsible=icon]:hidden">
              No projects yet.
            </p>
          )}

          {!loading && !error &&
            projects.map(project => (
              <ContextMenu key={project.id} items={() => projectMenu(project)} disabled={renamingId === project.id}
                priority={MENU_PRIORITY.project}
                className={cn('rounded-md', dropOverId === project.id && 'bg-sidebar-accent ring-2 ring-sidebar-ring')}
                wrapperProps={projectDropProps(project)}
              >
              <SidebarMenuItem>
                {renamingId === project.id ? (
                  // Rename in place: the name becomes a text field (Enter saves, Escape cancels)
                  <div className="flex h-8 items-center gap-2 px-2">
                    <span
                      style={{ '--c': project.color } as React.CSSProperties}
                      className="size-2.5 shrink-0 rounded-full bg-(--c)"
                    />
                    <InlineRename
                      value={project.name}
                      maxLength={64}
                      aria-label="Project name"
                      className="h-6 text-sm"
                      onSubmit={name => rename(project, name)}
                      onCancel={() => setRenamingId(null)}
                    />
                  </div>
                ) : (
                <SidebarMenuButton
                  href={`/projects/${project.id}`}
                  isActive={project.id === currentId}
                  tooltip={project.name}
                  className="max-md:pr-20"   // room for the count + buttons, so a long name truncates before them
                >
                  {/* Colour dot: the project's colour, via a CSS variable so it can change at runtime */}
                  <span
                    style={{ '--c': project.color } as React.CSSProperties}
                    className="size-2.5 shrink-0 rounded-full bg-(--c)"
                  />
                  <span className="truncate">{project.name}</span>
                </SidebarMenuButton>
                )}
                {renameError?.id === project.id && (
                  <p className="px-2 pb-1 text-xs text-destructive">{renameError.message}</p>
                )}
                {/* The count makes room for the actions while the row is hovered or focused */}
                {counts[project.id] !== undefined && (
                  // On small screens the edit/delete buttons are always shown (no hover), so the count sits left of them
                  <SidebarMenuBadge className="transition-opacity max-md:right-14 md:group-hover/menu-item:opacity-0 md:group-focus-within/menu-item:opacity-0">
                    {counts[project.id]}
                  </SidebarMenuBadge>
                )}
                <SidebarMenuAction
                  showOnHover
                  onPress={() => setEditing(project)}
                  aria-label={`Edit ${project.name}`}
                  className="right-7"
                >
                  <Pencil />
                </SidebarMenuAction>
                <SidebarMenuAction
                  showOnHover
                  onPress={() => setDeleting(project)}
                  aria-label={`Delete ${project.name}`}
                  className="hover:text-destructive"
                >
                  <Trash2 />
                </SidebarMenuAction>
              </SidebarMenuItem>
              </ContextMenu>
            ))}
        </SidebarMenu>
      </SidebarGroupContent>

      <EditProjectDialog
        project={editing}
        onClose={() => setEditing(null)}
        onSaved={saved => {
          const created = editing === 'new'
          setEditing(null)
          onChanged()
          if (created) navigate(`/projects/${saved.id}`)   // open the new project's board
        }}
      />
      <ConfirmDialog
        isOpen={deleting !== null}
        title="Delete project?"
        description={
          <>
            <strong className="text-foreground">{deleting?.name}</strong> and all of its tasks
            {deleting && counts[deleting.id] !== undefined ? ` (${counts[deleting.id]})` : ''} will be
            deleted. This can't be undone.
          </>
        }
        confirmLabel="Delete project"
        onConfirm={confirmDelete}
        onClose={() => setDeleting(null)}
      />
    </SidebarGroup>
  )
}

function UserFooter({ user }: { user: UserResponse | null }) {
  const navigate = useNavigate()
  const isProfile = useMatch('/profile') !== null
  // The token already has the email, so that shows straight away; the name comes from the API
  const email = user?.email ?? getValidStoredToken()?.email ?? ''
  const name = user?.fullName.trim() || email.split('@')[0]

  const signOut = () => {
    localStorage.removeItem('token')
    navigate('/sign-in')
  }

  return (
    <div className="flex items-center gap-1 group-data-[collapsible=icon]:px-0">
      {/* Avatar + name: opens the profile page */}
      <AriaLink
        href="/profile"
        aria-label="Your profile"
        aria-current={isProfile ? 'page' : undefined}
        className={cn(
          'flex min-w-0 flex-1 items-center gap-2 rounded-md px-2 py-1.5 outline-none transition-colors',
          'hover:bg-sidebar-accent focus-visible:ring-2 focus-visible:ring-sidebar-ring',
          'group-data-[collapsible=icon]:p-0 group-data-[collapsible=icon]:hover:bg-transparent',
          isProfile && 'bg-sidebar-accent',
        )}
      >
        {user ? (
          <UserAvatar name={name} avatarUrl={user.avatarUrl} className="shrink-0" />
        ) : (
          <Skeleton className="size-8 shrink-0 rounded-full" />
        )}
        <div className="flex min-w-0 flex-1 flex-col text-sm leading-tight group-data-[collapsible=icon]:hidden">
          {user ? (
            <span className="truncate font-medium">{name}</span>
          ) : (
            <Skeleton className="mb-1 h-3.5 w-24" />
          )}
          <span className="truncate text-xs text-muted-foreground">{email}</span>
        </div>
      </AriaLink>
      <ThemeToggle className="group-data-[collapsible=icon]:hidden" />
      <Button
        variant="ghost"
        size="icon"
        onClick={signOut}
        aria-label="Sign out"
        className="group-data-[collapsible=icon]:hidden"
      >
        <LogOut />
      </Button>
    </div>
  )
}

export default function AppLayout() {
  const navigate = useNavigate()
  const projectsState = useProjects()
  // "Due in under an hour" reminders for tasks in every project (in-app + system notification)
  const { reminders, dismiss: dismissReminder } = useDueReminders(projectsState.projects, id => navigate(`/projects/${id}`))
  const [projectsVersion, setProjectsVersion] = useState(0)
  const [user, setUser] = useState<UserResponse | null>(null)

  useEffect(() => {
    let cancelled = false
    Promise.all([getCurrentUser(), getCustomThemes().catch(() => null)])
      .then(([u, customThemes]) => {
        if (cancelled) return
        // Signing in on another device brings your theme along. Imported themes first, so a saved
        // imported theme can be found (null: couldn't load them, keep the ones cached in this browser)
        if (customThemes !== null) setCustomThemes(parseThemeList(customThemes), { fade: false })
        adoptSavedTheme(u)
        setUser(u)
      })
      .catch(() => {})   // no name then: the footer keeps showing the email
    return () => { cancelled = true }
  }, [])
  useThemeSync(user, setUser)

  // Live chat: connected while you're in the app (signing out leaves AppLayout, which disconnects)
  useEffect(() => {
    startChat()
    return stopChat
  }, [])
  const chat = useFriends()

  const context: AppLayoutContext = {
    reloadProjects: projectsState.reload,
    projectsVersion,
    user,
    setUser,
    projects: projectsState.projects,
    chat,
  }
  const onProjectsChanged = () => {
    projectsState.reload()
    setProjectsVersion(v => v + 1)
  }

  // The sidebar's links are React Aria links (href, not asChild). This makes them navigate
  // through React Router instead of reloading the page.
  return (
    <AriaRouterProvider navigate={navigate} useHref={useHref}>
      <SidebarProvider>
        <Sidebar collapsible="icon">
          <SidebarHeader>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton href="/" size="lg" tooltip="TaskFlow">
                  {/* The full logo, nearly as wide as the sidebar (h-9 ≈ 200px of its 224px); only
                      the plane T while it's collapsed to icons. The sizes need ! because the button
                      shrinks every svg inside it to icon size ([&_svg]:size-4) */}
                  <span className="flex h-9 shrink-0 items-center group-data-[collapsible=icon]:h-8">
                    <Logo className="h-9! w-auto! group-data-[collapsible=icon]:hidden" />
                    <LogoMark className="hidden size-8! group-data-[collapsible=icon]:block" />
                  </span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarHeader>

          <SidebarContent>
            <ProjectsGroup projectsState={projectsState} onChanged={onProjectsChanged} />
            <FriendsGroup chat={chat} />
          </SidebarContent>

          <SidebarFooter>
            <UserFooter user={user} />
          </SidebarFooter>

          <SidebarRail />
        </Sidebar>

        {/* Each page draws its own header (with the SidebarTrigger), like the preview */}
        <SidebarInset>
          <Outlet context={context} />
        </SidebarInset>
        <DueReminderToasts
          reminders={reminders}
          onOpen={r => navigate(`/projects/${r.projectId}`)}
          onDismiss={dismissReminder}
        />
      </SidebarProvider>
    </AriaRouterProvider>
  )
}
