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

/** PUT: replaces name, description and colour. 409 if another of your projects has the name. */
export async function updateProject(projectId: number, req: Project.PutProjectRequest): Promise<Project.ProjectResponse>{
    return sendHTTPRequest<Project.ProjectResponse>( `/projects/${projectId}`, {
        method: "PUT",
        body: JSON.stringify(req)
    });
}

/** Deletes the project and, through the database cascade, all of its tasks. */
export async function deleteProject(projectId: number): Promise<void>{
    return sendHTTPRequest<void>( `/projects/${projectId}`, { method: "DELETE" });
}

export async function getTasksInProject(
    projectId: number,
    filters: { status?: Enum.TaskStatus; tagId?: number; priority?: Enum.TaskPriority; includeCompleted?: boolean } = {}
): Promise<Task.TaskResponse[]> {
    const params = new URLSearchParams();
    // Compare against undefined, not truthiness: Todo and Low are 0, which is falsy.
    if (filters.status !== undefined) params.set("status", String(filters.status));
    if (filters.tagId !== undefined) params.set("tagId", String(filters.tagId));
    if (filters.priority !== undefined) params.set("priority", String(filters.priority));
    if (filters.includeCompleted) params.set("includeCompleted", "true");   // also timed-out done tasks

    const qs = params.toString();
    let path = `/projects/${projectId}/tasks`;
    if(qs) path += `?${qs}`;
    return await sendHTTPRequest<Task.TaskResponse[]>( path );
}