using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
using Api.Data;
using Api.DTOs;
using Api.DTOs.Mappings;
using Api.Hubs;
using Api.Models;

namespace Api.Controllers;

// Friends and friend requests. Only friends can chat (ChatController).
[ApiController]
[Route("api/friends")]
[Authorize]
public class FriendsController(AppDatabaseContext db, IHubContext<ChatHub> hub) : ControllerBase
{
    private int CurrentUserId =>
        int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    // Both sides' friends lists changed: their sidebars reload
    private Task NotifyFriendsChanged(int a, int b, CancellationToken ct) =>
        hub.Clients.Users([a.ToString(), b.ToString()]).SendAsync("friendsChanged", ct);

    [HttpGet] // api/friends: friends (with their last message and unread count) and pending requests
    public async Task<ActionResult<FriendsResponse>> GetFriends(CancellationToken ct)
    {
        var me = CurrentUserId;
        var links = await db.Friendships.AsNoTracking()
            .Where(f => f.RequesterId == me || f.AddresseeId == me)
            .ToListAsync(ct);

        int Other(Friendship f) => f.RequesterId == me ? f.AddresseeId : f.RequesterId;
        var otherIds = links.Select(Other).ToList();
        var users = await db.Users.AsNoTracking()
            .Where(u => otherIds.Contains(u.Id))
            .Select(u => new { u.Id, u.FullName, u.Email, u.AvatarUrl })
            .ToDictionaryAsync(u => u.Id, ct);

        var friendIds = links.Where(f => f.Status == FriendshipStatus.Accepted).Select(Other).ToList();

        // The newest message with each friend, in either direction
        var lastIds = await db.Messages.AsNoTracking()
            .Where(m => (m.SenderId == me && friendIds.Contains(m.RecipientId)) ||
                        (m.RecipientId == me && friendIds.Contains(m.SenderId)))
            .GroupBy(m => m.SenderId == me ? m.RecipientId : m.SenderId)
            .Select(g => g.Max(m => m.Id))
            .ToListAsync(ct);
        var lastByFriend = await db.Messages.AsNoTracking()
            .Where(m => lastIds.Contains(m.Id))
            .ToDictionaryAsync(m => m.SenderId == me ? m.RecipientId : m.SenderId, ct);

        var unreadByFriend = await db.Messages.AsNoTracking()
            .Where(m => m.RecipientId == me && m.ReadAt == null && friendIds.Contains(m.SenderId))
            .GroupBy(m => m.SenderId)
            .Select(g => new { FriendId = g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.FriendId, x => x.Count, ct);

        var friends = friendIds
            .Where(users.ContainsKey)
            .Select(id => new FriendResponse(
                id,
                users[id].FullName,
                users[id].AvatarUrl,
                lastByFriend.GetValueOrDefault(id)?.ToResponse(),
                unreadByFriend.GetValueOrDefault(id)))
            // Latest conversation first; friends you haven't talked to yet after, by name
            .OrderByDescending(f => f.LastMessage?.Id ?? 0)
            .ThenBy(f => f.FullName)
            .ToList();

        var requests = links
            .Where(f => f.Status == FriendshipStatus.Pending && users.ContainsKey(Other(f)))
            .OrderByDescending(f => f.CreatedAt)
            .Select(f =>
            {
                var u = users[Other(f)];
                return new FriendRequestResponse(f.Id, u.Id, u.FullName, u.Email, u.AvatarUrl, f.AddresseeId == me, f.CreatedAt);
            })
            .ToList();

        return new FriendsResponse(friends, requests);
    }

    [HttpPost("requests")] // api/friends/requests { email }
    public async Task<IActionResult> SendRequest(SendFriendRequest req, CancellationToken ct)
    {
        var me = CurrentUserId;
        var email = req.Email.Trim().ToLowerInvariant();
        var target = await db.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Email == email, ct);
        if (target is null) return NotFound("No account with that email.");
        if (target.Id == me) return BadRequest("That's your own email.");

        var existing = await db.Friendships.Between(me, target.Id).FirstOrDefaultAsync(ct);
        if (existing is { Status: FriendshipStatus.Accepted })
            return Conflict("You're already friends.");
        if (existing is not null && existing.RequesterId == me)
            return Conflict("You already sent them a request.");

        if (existing is not null)
        {
            // They had already asked you: asking back accepts it
            existing.Status = FriendshipStatus.Accepted;
            existing.AcceptedAt = DateTimeOffset.UtcNow;
        }
        else
        {
            db.Friendships.Add(new Friendship { RequesterId = me, AddresseeId = target.Id });
        }
        await db.SaveChangesAsync(ct);
        await NotifyFriendsChanged(me, target.Id, ct);
        return NoContent();
    }

    [HttpPost("requests/{id:int}/accept")] // only the person who was asked
    public async Task<IActionResult> AcceptRequest(int id, CancellationToken ct)
    {
        var me = CurrentUserId;
        var request = await db.Friendships.FirstOrDefaultAsync(
            f => f.Id == id && f.AddresseeId == me && f.Status == FriendshipStatus.Pending, ct);
        if (request is null) return NotFound();

        request.Status = FriendshipStatus.Accepted;
        request.AcceptedAt = DateTimeOffset.UtcNow;
        await db.SaveChangesAsync(ct);
        await NotifyFriendsChanged(me, request.RequesterId, ct);
        return NoContent();
    }

    [HttpDelete("requests/{id:int}")] // decline (they asked you) or cancel (you asked them)
    public async Task<IActionResult> DeleteRequest(int id, CancellationToken ct)
    {
        var me = CurrentUserId;
        var request = await db.Friendships.FirstOrDefaultAsync(
            f => f.Id == id && f.Status == FriendshipStatus.Pending && (f.RequesterId == me || f.AddresseeId == me), ct);
        if (request is null) return NotFound();

        db.Friendships.Remove(request);
        await db.SaveChangesAsync(ct);
        await NotifyFriendsChanged(request.RequesterId, request.AddresseeId, ct);
        return NoContent();
    }

    [HttpDelete("{userId:int}")] // unfriend; the messages are kept, and come back if you become friends again
    public async Task<IActionResult> RemoveFriend(int userId, CancellationToken ct)
    {
        var me = CurrentUserId;
        var deleted = await db.Friendships.Between(me, userId)
            .Where(f => f.Status == FriendshipStatus.Accepted)
            .ExecuteDeleteAsync(ct);
        if (deleted == 0) return NotFound();

        await NotifyFriendsChanged(me, userId, ct);
        return NoContent();
    }
}
