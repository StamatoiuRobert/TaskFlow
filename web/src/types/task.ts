import {
    TaskStatus, 
    TaskPriority
} from "./enums";
import type { Tag } from "./tag";
import type { Comment } from "./comment";

interface CreateTaskRequest{
    name: string,
    description?: string,
    status?: TaskStatus ,
    priority?: TaskPriority,
    dueDate?: string | null,
    projectId: number,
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
    projectId: number,
    ownerId: number,
    tagIds: number[],
    commentIds: number[]
}

type Task = {
    name: string,
    description?: string
    status: TaskStatus,
    priority: TaskPriority,
    dueDate?: string,
    createdAt: string,
    tags: Tag[],
    comments: Comment[]
}

export type {
    CreateTaskRequest,
    UpdateTaskRequest,
    UpdateTaskStatusRequest,
    TaskResponse,
    Task
}