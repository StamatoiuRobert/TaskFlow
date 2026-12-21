import * as Task from "@/types/task";
import * as Enum from "@/types/enums";
import * as Project from "@/types/project";
import { sendHTTPRequest } from "./client";

export async function getMyProjects(): Promise<Project.ProjectResponse[]>{
    return sendHTTPRequest<Project.ProjectResponse[]>( "/projects" );
}

export async function getProjectById(projectId: number): Promise<Project.ProjectResponse>{
    return sendHTTPRequest<Project.ProjectResponse>( `/projects/${projectId}`);
}

export async function createProject(req: Project.CreateProjectRequest): Promise<Project.ProjectResponse>{
    return sendHTTPRequest<Project.ProjectResponse>( "/projects", {
        method: "POST",
        body: JSON.stringify(req)
    });
}

export async function getTasksInProject(
    projectId: number,
    filters: { status?: Enum.TaskStatus; tagId?: number; priority?: Enum.TaskPriority } = {}
): Promise<Task.TaskResponse[]> {
    const params = new URLSearchParams();
    // Compare against undefined, not truthiness: Todo and Low are 0, which is falsy.
    if (filters.status !== undefined) params.set("status", String(filters.status));
    if (filters.tagId !== undefined) params.set("tagId", String(filters.tagId));
    if (filters.priority !== undefined) params.set("priority", String(filters.priority));

    const qs = params.toString();
    let path = `/projects/${projectId}/tasks`;
    if(qs) path += `?${qs}`;
    return await sendHTTPRequest<Task.TaskResponse[]>( path );
}