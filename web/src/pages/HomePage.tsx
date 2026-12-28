import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { FolderKanban, Plus, RotateCw } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { SidebarTrigger } from '@/components/ui/sidebar'
import EditProjectDialog from '@/components/projects/EditProjectDialog'
import { useProjects } from '@/hooks/useProjects'
import { useAppLayout } from '@/hooks/useAppLayout'

// "/" has no board of its own: open the first project, or explain that there are none yet.
export default function HomePage() {
  const { projects, loading, error, refetch } = useProjects()
  const { reloadProjects } = useAppLayout()
  const navigate = useNavigate()
  const [creating, setCreating] = useState(false)

  if (!loading && !error && projects.length > 0) {
    return <Navigate to={`/projects/${projects[0].id}`} replace />
  }

  return (
    <div className="flex min-h-svh flex-col">
      <header className="flex items-center gap-4 border-b px-6 py-3">
        <SidebarTrigger className="-ml-2" />
        {loading && <Skeleton className="h-6 w-48" />}
      </header>

      {!loading && (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
          {error ? (
            <>
              <p className="text-sm text-destructive">Couldn't load your projects: {error}</p>
              <Button variant="outline" onClick={refetch}><RotateCw /> Retry</Button>
            </>
          ) : (
            <>
              <FolderKanban className="size-10 text-muted-foreground" />
              <p className="font-medium">No projects yet</p>
              <p className="text-sm text-muted-foreground">Create a project to start adding tasks.</p>
              <Button onPress={() => setCreating(true)} className="mt-2">
                <Plus /> Create project
              </Button>
            </>
          )}
        </div>
      )}

      <EditProjectDialog
        project={creating ? 'new' : null}
        onClose={() => setCreating(false)}
        onSaved={saved => {
          setCreating(false)
          reloadProjects()                    // show it in the sidebar
          navigate(`/projects/${saved.id}`)   // and open its board
        }}
      />
    </div>
  )
}
