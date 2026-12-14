using System.ComponentModel.DataAnnotations;

namespace Api.DTOs;

// TaskItemId comes from the route, AuthorId from the logged-in user: neither is sent by the client.
public record CreateCommentRequest(
    [Required, MaxLength(4000), RegularExpression(@".*\S.*")] string Text
);

public record UpdateCommentRequest(
    [Required, MaxLength(4000), RegularExpression(@".*\S.*")] string Text
);

public record CommentResponse(
    int Id,
    string Text,
    DateTimeOffset CreatedAt,
    int TaskItemId,
    int AuthorId
);
