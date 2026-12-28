import type { Task } from "./task"

interface CreateProjectRequest {
    name: string,
    description?: string | null,
    color?: string | null
}

interface PutProjectRequest{
    name: string,
    description: string,
    color: string
}

interface ProjectResponse{
    id: number,
    name: string,
    description: string,
    color: string,
    createdAt: string,
    ownerId: number
}

type Project = {
    name: string,
    description: string,
    color: string,
    createdAt: string,
    ownerId: number,
    tasks: Task[]
}


export type {
    CreateProjectRequest,
    PutProjectRequest,
    ProjectResponse,
    Project
}