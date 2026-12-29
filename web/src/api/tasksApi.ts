import * as Task from "@/types/task";
import * as Enums from "@/types/enums";
import { sendHTTPRequest } from "./client";
import type { CommentResponse, CreateCommentRequest } from "@/types/comment";

export async function createTask(req: Task.CreateTaskRequest): Promise<Task.TaskResponse>{
    return sendHTTPRequest<Task.TaskResponse>("/tasks",
        {
            method: "POST",
            body: JSON.stringify(req)
        }
    );
}

/** PUT: replaces every editable field, including the whole tag set. */
export async function updateTask(taskId: number, req: Task.UpdateTaskRequest): Promise<Task.TaskResponse>{
    return sendHTTPRequest<Task.TaskResponse>(`/tasks/${taskId}`,
        {
            method: "PUT",
            body: JSON.stringify(req)
        }
    );
}

export async function getTaskById(taskId: number): Promise<Task.TaskResponse>{
    return await sendHTTPRequest<Task.TaskResponse>(`/tasks/${taskId}`);
}

export async function deleteTask(taskId: number): Promise<void>{
    return await sendHTTPRequest<void>(`/tasks/${taskId}`,
        {
            method: "DELETE"
        }
    );
} 

export async function changeTaskStatus(taskId: number, newStatus: Enums.TaskStatus): Promise<Task.TaskResponse>{
    return await sendHTTPRequest<Task.TaskResponse>(`/tasks/${taskId}/status`,
        {
            method: "PATCH",
            body: JSON.stringify({status: newStatus} as Task.UpdateTaskStatusRequest)
        }
    );
}

export async function moveTaskToProject(taskId: number, projectId: number): Promise<Task.TaskResponse>{
    return await sendHTTPRequest<Task.TaskResponse>(`/tasks/${taskId}/project`,
        {
            method: "PATCH",
            body: JSON.stringify({ projectId })
        }
    );
}

export async function addTagToTask(taskId: number, tagId: number): Promise<void>{
    return await sendHTTPRequest<void>(
        `/tasks/${taskId}/tags/${tagId}`,
        {method: "POST"}
    );
}

export async function deleteTagFromTask(taskId: number, tagId: number): Promise<void>{
    return await sendHTTPRequest<void>(
        `/tasks/${taskId}/tags/${tagId}`,
        {method: "DELETE"}
    );
}

export async function createCommentAtTask(taskId: number, req: CreateCommentRequest): Promise<CommentResponse>{
    return await sendHTTPRequest<CommentResponse>(
        `/tasks/${taskId}/comments`,
        {
            method: "POST",
            body: JSON.stringify(req)
        }
    );
}
/** Search the user's tasks by name and description; all projects, or one when projectId is given. */
export async function searchTasks(q: string, projectId?: number, signal?: AbortSignal): Promise<Task.TaskResponse[]>{
    const params = new URLSearchParams({ q });
    if (projectId !== undefined) params.set("projectId", String(projectId));
    return await sendHTTPRequest<Task.TaskResponse[]>(`/tasks?${params}`, { signal });
}
