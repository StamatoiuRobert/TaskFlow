using Api.Models;

namespace Api.DTOs.Mappings;

public static class UserMappings
{
    // Entity -> response. Safe to send to the client: no PasswordHash.
    public static UserResponse ToResponse(this User u) =>
        new(u.Id, u.FullName, u.Email, u.CreatedAt);

    // Create request -> new entity.
    // No Id here: the database generates it, and EF fills user.Id after SaveChangesAsync().
    public static User ToEntity(this CreateUserRequest r) => new()
    {
        FullName = r.FullName.Trim(),
        Email = r.Email.Trim().ToLowerInvariant(),
        PasswordHash = BCrypt.Net.BCrypt.HashPassword(r.Password),
    };

    // Update request -> apply onto an entity already loaded from the database.
    // Only fields the client actually sent (non-null) are changed.
    public static void ApplyTo(this UpdateUserRequest r, User u)
    {
        if (r.FullName is not null) u.FullName = r.FullName.Trim();
        if (r.Email is not null) u.Email = r.Email.Trim().ToLowerInvariant();
        if (r.Password is not null) u.PasswordHash = BCrypt.Net.BCrypt.HashPassword(r.Password);
    }
}
