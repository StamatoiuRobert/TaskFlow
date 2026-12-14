using System.ComponentModel.DataAnnotations;

namespace Api.DTOs;

// Same pattern as the database check constraint ck_tag_color_hex.
internal static class TagRules
{
    public const string ColorHex = "^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$";
}

public record CreateTagRequest(
    [Required, MaxLength(32)] string Name,
    [RegularExpression(TagRules.ColorHex, ErrorMessage = "Color must be a hex code like #fff or #1a2b3c.")]
    string? Color = null
);

// Every field is optional: only the ones sent (non-null) are changed.
public record UpdateTagRequest(
    [MinLength(1), MaxLength(32)] string? Name = null,
    [RegularExpression(TagRules.ColorHex, ErrorMessage = "Color must be a hex code like #fff or #1a2b3c.")]
    string? Color = null
);

public record TagResponse(
    int Id,
    string Name,
    string Color
);
