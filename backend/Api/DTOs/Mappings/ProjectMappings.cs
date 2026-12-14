using Api.Models;

namespace Api.DTOs.Mappings;

public static class ProjectMappings
{
    public static ProjectResponse ToResponse(this Project p) =>
        new(p.Id, p.Name, p.Description, p.Color, p.CreatedAt, p.OwnerId);

    // No Id: the database generates it, and EF fills project.Id after SaveChangesAsync().
    // ownerId is passed in by the controller (the logged-in user).
    public static Project ToEntity(this CreateProjectRequest r, int ownerId)
    {
        var project = new Project
        {
            Name = r.Name.Trim(),
            Description = r.Description?.Trim() ?? string.Empty,
            OwnerId = ownerId,
        };
        if (r.Color is not null) project.Color = r.Color.ToLowerInvariant(); // otherwise keep the entity default
        return project;
    }

    // Apply onto a project already loaded from the database
    public static void ApplyTo(this PutProjectRequest r, Project p)
    {
        p.Name = r.Name.Trim();
        p.Description = r.Description.Trim();
        p.Color = r.Color.ToLowerInvariant();
    }
}
