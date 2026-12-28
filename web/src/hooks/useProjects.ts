import { getMyProjects } from "@/api/projectApis";
import type { ProjectResponse } from "@/types/project"
import { useState, useEffect } from "react"

function useProjects() {
    const [projects, setProjects] = useState<ProjectResponse[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        getMyProjects()
            .then(setProjects)
            .catch(e => setError(e instanceof Error ? e.message : String(e)))
            .finally(() => setLoading(false))
    }, [attempt]);

    const refetch = () => {
        setLoading(true);
        setError(null);
        setAttempt(a => a + 1);
    }

    // Fetch again in the background, keeping the current list on screen (no skeletons).
    // For after an edit or delete, when the list is already there.
    const reload = () => setAttempt(a => a + 1);

    return { projects, loading, error, refetch, reload };
}

export { useProjects }