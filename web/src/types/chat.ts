// Matches backend/Api/DTOs/ChatDTOs.cs

export interface MessageResponse {
    id: number;
    senderId: number;
    recipientId: number;
    text: string;
    createdAt: string;
    readAt: string | null;
}

/** A friend in the sidebar: the last message either of you sent, and how many of theirs you haven't read. */
export interface FriendResponse {
    userId: number;
    fullName: string;
    avatarUrl: string | null;
    lastMessage: MessageResponse | null;
    unreadCount: number;
}

/** A pending friend request. Incoming: they asked you; otherwise you asked them. */
export interface FriendRequestResponse {
    id: number;
    userId: number;
    fullName: string;
    email: string;
    avatarUrl: string | null;
    incoming: boolean;
    createdAt: string;
}

export interface FriendsResponse {
    friends: FriendResponse[];
    requests: FriendRequestResponse[];
}

/** Pushed by the chat hub when they've read your messages. */
export interface ReadEvent {
    readerId: number;
    readAt: string;
}

/** Pushed by the chat hub while they type to you. */
export interface TypingEvent {
    userId: number;
}
