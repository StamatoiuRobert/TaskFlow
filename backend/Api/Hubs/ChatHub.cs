using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;
using Api.Data;

namespace Api.Hubs;

/// <summary>
/// Live connection for chat, at /api/hubs/chat. The server pushes events to the signed-in users:
///   message         a message you sent or received (MessageResponse)
///   read            { readerId, readAt }: they read your messages ("Seen")
///   typing          { userId }: they're typing to you
///   friendsChanged  a request or friendship involving you changed: reload the friends list
/// Messages are sent through the REST API (ChatController); the only call from the browser is Typing.
/// Clients.User(id) works with the user id: SignalR takes it from the NameIdentifier claim, as the
/// controllers do.
/// </summary>
[Authorize]
public class ChatHub(AppDatabaseContext db) : Hub
{
    public async Task Typing(int toUserId)
    {
        var me = int.Parse(Context.UserIdentifier!);
        if (await db.AreFriendsAsync(me, toUserId, Context.ConnectionAborted))
            await Clients.User(toUserId.ToString()).SendAsync("typing", new { userId = me });
    }
}
