using Api.Models;

namespace Api.DTOs.Mappings;

public static class TagMappings
{
    public static TagResponse ToResponse(this Tag t) =>
        new(t.Id, t.Name, t.Color);

    // No Id: the database generates it, and EF fills tag.Id after SaveChangesAsync().
    public static Tag ToEntity(this CreateTagRequest r)
    {
        var tag = new Tag { Name = r.Name.Trim() };
        if (r.Color is not null) tag.Color = r.Color.ToLowerInvariant(); // otherwise keep the entity default
        return tag;
    }

    // Apply onto a tag already loaded from the database; null fields are left unchanged.
    public static void ApplyTo(this UpdateTagRequest r, Tag t)
    {
        if (r.Name is not null) t.Name = r.Name.Trim();
        if (r.Color is not null) t.Color = r.Color.ToLowerInvariant();
    }
}
