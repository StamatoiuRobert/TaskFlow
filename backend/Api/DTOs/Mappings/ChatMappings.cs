using Api.Models;

namespace Api.DTOs.Mappings;

public static class ChatMappings
{
    public static MessageResponse ToResponse(this Message m) =>
        new(m.Id, m.SenderId, m.RecipientId, m.Text, m.CreatedAt, m.ReadAt);
}
