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

// The conversation with one friend. Everything here is 404 unless you're friends.
[ApiController]
[Route("api/chats/{userId:int}")]
[Authorize]
public class ChatController(AppDatabaseContext db, IHubContext<ChatHub> hub) : ControllerBase
{
    private const int MaxPage = 100;

    private int CurrentUserId =>
        int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    [HttpGet("messages")] // ?before={id}&limit=50: a page of messages, oldest first; before = load older
    public async Task<ActionResult<List<MessageResponse>>> GetMessages(
        int userId, [FromQuery] long? before, [FromQuery] int limit = 50, CancellationToken ct = default)
    {
        var me = CurrentUserId;
        if (!await db.AreFriendsAsync(me, userId, ct)) return NotFound();

        var query = db.Messages.AsNoTracking().Conversation(me, userId);
        if (before is long b) query = query.Where(m => m.Id < b);

        var page = await query
            .OrderByDescending(m => m.Id)
            .Take(Math.Clamp(limit, 1, MaxPage))
            .ToListAsync(ct);
        page.Reverse();
        return page.Select(m => m.ToResponse()).ToList();
    }

    [HttpPost("messages")] // { text }
    public async Task<ActionResult<MessageResponse>> SendMessage(int userId, SendMessageRequest req, CancellationToken ct)
    {
        var me = CurrentUserId;
        var text = req.Text.Trim();
        if (text.Length == 0)
        {
            ModelState.AddModelError("Text", "Write a message first.");
            return ValidationProblem();
        }
        if (!await db.AreFriendsAsync(me, userId, ct)) return NotFound();

        var message = new Message { SenderId = me, RecipientId = userId, Text = text };
        db.Messages.Add(message);
        await db.SaveChangesAsync(ct);

        // Both sides, so your other tabs and devices show it too
        var response = message.ToResponse();
        await hub.Clients.Users([me.ToString(), userId.ToString()]).SendAsync("message", response, ct);
        return response;
    }

    [HttpPost("read")] // you've seen everything they sent: their side shows "Seen"
    public async Task<IActionResult> MarkRead(int userId, CancellationToken ct)
    {
        var me = CurrentUserId;
        if (!await db.AreFriendsAsync(me, userId, ct)) return NotFound();

        var now = DateTimeOffset.UtcNow;
        var updated = await db.Messages
            .Where(m => m.SenderId == userId && m.RecipientId == me && m.ReadAt == null)
            .ExecuteUpdateAsync(s => s.SetProperty(m => m.ReadAt, now), ct);

        if (updated > 0)
            await hub.Clients.User(userId.ToString()).SendAsync("read", new { readerId = me, readAt = now }, ct);
        return NoContent();
    }
}
