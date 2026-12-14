using System.ComponentModel.DataAnnotations;

namespace Api.DTOs;

// Same pattern as the database check constraint ck_project_color_hex.
internal static class ProjectRules
{
    public const string ColorHex = "^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$";
}

// OwnerId is not here on purpose: it comes from the logged-in user, never from the client.
public record CreateProjectRequest(
    [Required, MaxLength(64)] string Name,
    [MaxLength(10000)] string? Description = null,
    [RegularExpression(ProjectRules.ColorHex, ErrorMessage = "Color must be a hex code like #fff or #1a2b3c.")]
    string? Color = null
);

public record PutProjectRequest(
    [Required(AllowEmptyStrings = true), MinLength(1), MaxLength(64)] string Name,
    [Required, MaxLength(10000)] string Description,
    [Required, RegularExpression(ProjectRules.ColorHex, ErrorMessage = "Color must be a hex code like #fff or #1a2b3c.")]
    string Color
);

public record ProjectResponse(
    int Id,
    string Name,
    string Description,
    string Color,
    DateTimeOffset CreatedAt,
    int OwnerId
);
