import {
    TaskStatus, 
    TaskPriority
} from "./enums";

interface CreateTaskRequest{
    name: string, 
    description?: string,
    status?: TaskStatus ,
    priority?: TaskPriority,
    dueDate?: string | null,
    projectId?: number | null,
    tagIds?: number[] | null,
}

interface UpdateTaskStatusRequest{
    status?: TaskStatus | null
}

interface UpdateTaskRequest{
    name: string,
    description?: string,
    status?: TaskStatus,
    priority?: TaskPriority,
    dueDate?: string | null,
    tagIds: number[] | null,
}

interface TaskResponse{
    id: number,
    name: string,
    description?: string | null
    status: TaskStatus,
    priority: TaskPriority,
    dueDate?: string | null,
    createdAt: string,
    projectId?: number | null,
    ownerId: number,
    tagIds: number[],
    commentIds: number[]
}

export type {
    CreateTaskRequest,
    UpdateTaskRequest,
    UpdateTaskStatusRequest,
    TaskResponse,
}