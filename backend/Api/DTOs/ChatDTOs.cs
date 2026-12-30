using System.ComponentModel.DataAnnotations;

namespace Api.DTOs;

// ── Friends ─────────────────────────────────────────────────────────

// A friend in the sidebar: who they are, the last message either of you sent, and how many of
// theirs you haven't read.
public record FriendResponse(
    int UserId,
    string FullName,
    string? AvatarUrl,
    MessageResponse? LastMessage,
    int UnreadCount
);

// A pending friend request. Incoming: they asked you; otherwise you asked them.
public record FriendRequestResponse(
    int Id,
    int UserId,
    string FullName,
    string Email,
    string? AvatarUrl,
    bool Incoming,
    DateTimeOffset CreatedAt
);

// GET /api/friends
public record FriendsResponse(
    List<FriendResponse> Friends,
    List<FriendRequestResponse> Requests
);

// POST /api/friends/requests
public record SendFriendRequest(
    [Required, EmailAddress, MaxLength(64)] string Email
);

// ── Messages ────────────────────────────────────────────────────────

public record MessageResponse(
    long Id,
    int SenderId,
    int RecipientId,
    string Text,
    DateTimeOffset CreatedAt,
    DateTimeOffset? ReadAt
);

// POST /api/chats/{userId}/messages
public record SendMessageRequest(
    [Required, MaxLength(2000)] string Text
);
