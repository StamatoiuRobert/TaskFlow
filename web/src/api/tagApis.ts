import type { CreateTagRequest, TagResponse, UpdateTagRequest } from "@/types/tag";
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

/** PATCH: only the fields sent change. Tags are shared by all users. */
export async function updateTag(tagId: number, req: UpdateTagRequest): Promise<TagResponse>{
    return await sendHTTPRequest<TagResponse>(`/tags/${tagId}`, {
        method: "PATCH",
        body: JSON.stringify(req)
    });
}

/** Deletes the tag everywhere, including from other users' tasks (tags are shared). */
export async function deleteTag(tagId: number): Promise<void>{
    return await sendHTTPRequest<void>(`/tags/${tagId}`, { method: "DELETE" });
}
