namespace Api.Models;

// A chat message between two users. Kept when they stop being friends, so it comes back if
// they become friends again.
public class Message
{
    public long Id {get; set;}
    public int SenderId {get; set;}
    public int RecipientId {get; set;}
    public string Text {get; set;} = string.Empty;
    public DateTimeOffset CreatedAt {get; set;} = DateTimeOffset.UtcNow;
    // When the recipient opened the chat after it arrived ("Seen"). Null: unread.
    public DateTimeOffset? ReadAt {get; set;}
}
