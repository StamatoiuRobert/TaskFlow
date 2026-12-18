import type { CreateTagRequest, TagResponse } from "@/types/tag";
import { sendHTTPRequest } from "./client";


export async function createTag(req: CreateTagRequest): Promise<TagResponse> {
    return await sendHTTPRequest<TagResponse>(
        "/tags",
        {
            method: "POST",
            body: JSON.stringify(req)
        }
    );
}

export async function getAllTags(): Promise<TagResponse[]>{
    return await sendHTTPRequest<TagResponse[]>("/tags");
}

export async function getTaskTags(taskId: number): Promise<TagResponse[]>{
    return await sendHTTPRequest<TagResponse[]>(`/tasks/${taskId}/tags`);
}

