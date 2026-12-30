import type { FriendsResponse, MessageResponse } from "@/types/chat";
import { sendHTTPRequest } from "./client";

// ── Friends ───────────────────────────────────────────────────

/** Your friends (with the last message and unread count) and pending requests, both ways. */
export async function getFriends(): Promise<FriendsResponse> {
    return sendHTTPRequest<FriendsResponse>("/friends");
}

/** 404: no account with that email. 409: already friends, or already asked. Asking someone who asked you accepts it. */
export async function sendFriendRequest(email: string): Promise<void> {
    return sendHTTPRequest<void>("/friends/requests", {
        method: "POST",
        body: JSON.stringify({ email }),
    });
}

export async function acceptFriendRequest(requestId: number): Promise<void> {
    return sendHTTPRequest<void>(`/friends/requests/${requestId}/accept`, { method: "POST" });
}

/** Declines a request you got, or cancels one you sent. */
export async function deleteFriendRequest(requestId: number): Promise<void> {
    return sendHTTPRequest<void>(`/friends/requests/${requestId}`, { method: "DELETE" });
}

/** Unfriends. The messages are kept, and come back if you become friends again. */
export async function removeFriend(userId: number): Promise<void> {
    return sendHTTPRequest<void>(`/friends/${userId}`, { method: "DELETE" });
}

// ── Messages ──────────────────────────────────────────────────

export const MESSAGE_PAGE_SIZE = 50;

/** A page of the conversation, oldest first. `before`: a message id, to load the ones before it. */
export async function getMessages(userId: number, before?: number): Promise<MessageResponse[]> {
    const query = new URLSearchParams({ limit: String(MESSAGE_PAGE_SIZE) });
    if (before !== undefined) query.set("before", String(before));
    return sendHTTPRequest<MessageResponse[]>(`/chats/${userId}/messages?${query}`);
}

export async function sendMessage(userId: number, text: string): Promise<MessageResponse> {
    return sendHTTPRequest<MessageResponse>(`/chats/${userId}/messages`, {
        method: "POST",
        body: JSON.stringify({ text }),
    });
}

/** Marks everything they sent you as read; their side then shows "Seen". */
export async function markRead(userId: number): Promise<void> {
    return sendHTTPRequest<void>(`/chats/${userId}/read`, { method: "POST" });
}
