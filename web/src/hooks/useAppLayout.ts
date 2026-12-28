import { useOutletContext } from "react-router";

/** What AppLayout shares with the pages it renders through <Outlet context>. */
export type AppLayoutContext = {
    /** Reload the sidebar's projects and counts, e.g. after a task was deleted. */
    reloadProjects: () => void;
    /** Goes up whenever a project is edited, so a page showing it can fetch it again. */
    projectsVersion: number;
};

export function useAppLayout() {
    return useOutletContext<AppLayoutContext>();
}
