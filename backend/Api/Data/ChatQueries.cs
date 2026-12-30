using Microsoft.EntityFrameworkCore;
using Api.Models;

namespace Api.Data;

/// <summary>Queries shared by the friends and chat controllers and the chat hub.</summary>
public static class ChatQueries
{
    /// <summary>The friendship or request between two users, whichever of them asked.</summary>
    public static IQueryable<Friendship> Between(this IQueryable<Friendship> friendships, int a, int b) =>
        friendships.Where(f => (f.RequesterId == a && f.AddresseeId == b) || (f.RequesterId == b && f.AddresseeId == a));

    /// <summary>Whether the two users are (accepted) friends: only friends can chat.</summary>
    public static Task<bool> AreFriendsAsync(this AppDatabaseContext db, int a, int b, CancellationToken ct) =>
        db.Friendships.Between(a, b).AnyAsync(f => f.Status == FriendshipStatus.Accepted, ct);

    /// <summary>Every message between two users, in both directions.</summary>
    public static IQueryable<Message> Conversation(this IQueryable<Message> messages, int a, int b) =>
        messages.Where(m => (m.SenderId == a && m.RecipientId == b) || (m.SenderId == b && m.RecipientId == a));
}
