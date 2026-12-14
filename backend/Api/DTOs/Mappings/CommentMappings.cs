using Api.Models;

namespace Api.DTOs.Mappings;

public static class CommentMappings
{
    public static CommentResponse ToResponse(this Comment c) =>
        new(c.Id, c.Text, c.CreatedAt, c.TaskItemId, c.AuthorId);

    // No Id: the database generates it, and EF fills comment.Id after SaveChangesAsync().
    // taskItemId comes from the route, authorId from the logged-in user.
    public static Comment ToEntity(this CreateCommentRequest r, int taskItemId, int authorId) => new()
    {
        Text = r.Text.Trim(),
        TaskItemId = taskItemId,
        AuthorId = authorId,
    };

    // Apply onto a comment already loaded from the database.
    public static void ApplyTo(this UpdateCommentRequest r, Comment c)
    {
        c.Text = r.Text.Trim();
    }
}
