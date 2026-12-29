import { useOutletContext } from "react-router";
import type { UserResponse } from "@/types/user";
import type { ProjectResponse } from "@/types/project";
import type { ChatState } from "@/hooks/useFriends";

/** What AppLayout shares with the pages it renders through <Outlet context>. */
export type AppLayoutContext = {
    /** Reload the sidebar's projects and counts, e.g. after a task was deleted. */
    reloadProjects: () => void;
    /** Goes up whenever a project is edited, so a page showing it can fetch it again. */
    projectsVersion: number;
    /** The signed-in user (null while loading). The sidebar footer shows it. */
    user: UserResponse | null;
    /** Replace it after a change (name, picture), so the footer updates too. */
    setUser: (user: UserResponse) => void;
    /** The user's projects, as the sidebar shows them. */
    projects: ProjectResponse[];
    /** Friends, unread counts and "typing…", kept live (hooks/useFriends.ts). */
    chat: ChatState;
};

export function useAppLayout() {
    return useOutletContext<AppLayoutContext>();
}
