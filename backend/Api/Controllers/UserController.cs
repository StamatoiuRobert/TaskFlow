using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;
using Microsoft.EntityFrameworkCore;
using Api.Data;
using Api.DTOs;
using Api.DTOs.Mappings;
using Api.Services;
using Api.Models;
using System.IO.Compression;
using System.Text.Json;
using System.Text.RegularExpressions;

namespace Api.Controllers;

[ApiController]
[Route("/api/user")]
[Authorize]
public class UserController(AppDatabaseContext db, EmailDomainChecker emailDomains): ControllerBase
{
    private int CurrentUserId =>
        int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    // The signed-in user (name, email, ...), e.g. for the sidebar's profile footer
    [HttpGet]
    public async Task<ActionResult<UserResponse>> GetCurrentUser(CancellationToken ct)
    {
        var user = await db.Users
                        .AsNoTracking()
                        .FirstOrDefaultAsync(u => u.Id == CurrentUserId, ct);
        if(user is null)
            return NotFound();
        return user.ToResponse();
    }

    [HttpPut("preferences")]
    public async Task<ActionResult<UserResponse>> UpdatePreferences(UpdatePreferencesRequest req, CancellationToken ct)
    {
        var user = await db.Users
                        .AsTracking()
                        .FirstOrDefaultAsync(u => u.Id == CurrentUserId, ct);
        if(user is null)
            return NotFound();

        await using var transaction = await db.Database.BeginTransactionAsync(ct);

        user.ThemeId = req.ThemeId;
        user.ThemeMode = req.ThemeMode;
        await db.SaveChangesAsync(ct);

        if(user.DoneTaskTimeoutMinutes != req.DoneTaskTimeoutMinutes)
        {
            user.DoneTaskTimeoutMinutes = req.DoneTaskTimeoutMinutes;
            await db.SaveChangesAsync(ct);

            // Tasks that are already done follow the new setting, counting from now
            // ("Never" stops their countdowns)
            DateTimeOffset? expiresAt = req.DoneTaskTimeoutMinutes is int m ? DateTimeOffset.UtcNow.AddMinutes(m) : null;
            await db.Tasks
                .Where(t => t.OwnerId == CurrentUserId && t.Status == TaskItemStatus.Done)
                .Active()   // only running countdowns: completed tasks stay completed
                .ExecuteUpdateAsync(s => s.SetProperty(t => t.ExpiresAt, expiresAt), ct);
        }

        await transaction.CommitAsync(ct);
        return user.ToResponse();
    }

    // Imported themes: a JSON array of theme files (web/src/themes format). The client checks the colours;
    // the server only checks the shape it relies on (ids) and keeps the size in bounds.
    private const int MaxCustomThemes = 20;
    private const int MaxCustomThemesChars = 200_000;
    private static readonly Regex ThemeIdPattern = new("^[a-z0-9-]{1,32}$");

    [HttpGet("themes")]
    public async Task<ActionResult> GetCustomThemes(CancellationToken ct)
    {
        var json = await db.Users
                        .Where(u => u.Id == CurrentUserId)
                        .Select(u => u.CustomThemes)
                        .FirstOrDefaultAsync(ct);
        return Content(json ?? "[]", "application/json");
    }

    [HttpPut("themes")]
    public async Task<ActionResult> SaveCustomThemes([FromBody] JsonElement themes, CancellationToken ct)
    {
        var error = CheckCustomThemes(themes);
        if(error is not null)
        {
            ModelState.AddModelError("Themes", error);
            return ValidationProblem(ModelState);
        }

        var user = await db.Users
                        .AsTracking()
                        .FirstOrDefaultAsync(u => u.Id == CurrentUserId, ct);
        if(user is null)
            return NotFound();
        user.CustomThemes = themes.GetArrayLength() == 0 ? null : themes.GetRawText();
        await db.SaveChangesAsync(ct);
        return NoContent();
    }

    private static string? CheckCustomThemes(JsonElement themes)
    {
        if(themes.ValueKind != JsonValueKind.Array)
            return "Must be a list of themes";
        if(themes.GetArrayLength() > MaxCustomThemes)
            return $"At most {MaxCustomThemes} imported themes";
        if(themes.GetRawText().Length > MaxCustomThemesChars)
            return "The themes are too big";

        var ids = new HashSet<string>();
        foreach(var theme in themes.EnumerateArray())
        {
            if(theme.ValueKind != JsonValueKind.Object ||
               !theme.TryGetProperty("id", out var id) || id.ValueKind != JsonValueKind.String ||
               !ThemeIdPattern.IsMatch(id.GetString()!))
                return "Every theme needs an id of 1-32 lowercase letters, digits or dashes";
            if(!ids.Add(id.GetString()!))
                return $"Two themes share the id \"{id.GetString()}\"";
        }
        return null;
    }

    [HttpPost("password")]
    public async Task<ActionResult> ChangePassword(ChangePasswordRequest req, CancellationToken ct)
    {
        var user = await db.Users
                        .AsTracking()
                        .FirstOrDefaultAsync(u => u.Id == CurrentUserId, ct);
        if(user is null)
            return NotFound();
        if(!BCrypt.Net.BCrypt.Verify(req.CurrentPassword, user.PasswordHash))
        {
            ModelState.AddModelError(nameof(req.CurrentPassword), "Current password is incorrect");
            return ValidationProblem(ModelState);
        }
        user.PasswordHash = BCrypt.Net.BCrypt.HashPassword(req.NewPassword);
        await db.SaveChangesAsync(ct);
        return NoContent();
    }

    // Only small images as data URLs; the client crops and shrinks the picture before sending it
    private static readonly string[] AvatarPrefixes =
        ["data:image/jpeg;base64,", "data:image/png;base64,", "data:image/webp;base64,"];

    [HttpPut("avatar")]
    public async Task<ActionResult<UserResponse>> UpdateAvatar(UpdateAvatarRequest req, CancellationToken ct)
    {
        var prefix = AvatarPrefixes.FirstOrDefault(p => req.DataUrl.StartsWith(p, StringComparison.Ordinal));
        if(prefix is null || !Convert.TryFromBase64String(req.DataUrl[prefix.Length..], new byte[req.DataUrl.Length], out _))
        {
            ModelState.AddModelError(nameof(req.DataUrl), "Must be a JPEG, PNG or WebP image");
            return ValidationProblem(ModelState);
        }
        return await SetAvatar(req.DataUrl, ct);
    }

    [HttpDelete("avatar")]
    public async Task<ActionResult<UserResponse>> DeleteAvatar(CancellationToken ct) =>
        await SetAvatar(null, ct);

    private async Task<ActionResult<UserResponse>> SetAvatar(string? dataUrl, CancellationToken ct)
    {
        var user = await db.Users
                        .AsTracking()
                        .FirstOrDefaultAsync(u => u.Id == CurrentUserId, ct);
        if(user is null)
            return NotFound();
        user.AvatarUrl = dataUrl;
        await db.SaveChangesAsync(ct);
        return user.ToResponse();
    }

    [HttpDelete]
    public async Task<ActionResult> DeleteUserAccount(CancellationToken ct)
    {
        var deleted = await db.Users
                        .Where(u => u.Id == CurrentUserId)
                        .ExecuteDeleteAsync(ct);
        if(deleted != 1)
            return NotFound();
        return NoContent();
    }

    [HttpPatch]
    public async Task<ActionResult<UserResponse>> UpdateUserAccount(UpdateUserRequest req, CancellationToken ct)
    {
        var user = await db.Users
                        .AsTracking()
                        .FirstOrDefaultAsync(u => u.Id == CurrentUserId, ct);
        if(user is null)
            return NotFound();
        if( req.Email is not null &&
            await db.Users.AnyAsync(
                u => u.Email == req.Email.Trim().ToLowerInvariant() &&
                u.Id != CurrentUserId, ct
            )
        )
            return Conflict("An account with this email already exists");
        if( req.Email is not null &&
            req.Email.Trim().ToLowerInvariant() != user.Email &&
            !await emailDomains.CanReceiveMailAsync(req.Email, ct))
        {
            ModelState.AddModelError(nameof(req.Email),
                $"{EmailDomainChecker.DomainOf(req.Email)} doesn't receive email. Check for typos.");
            return ValidationProblem(ModelState);
        }
        req.ApplyTo(user);
        await db.SaveChangesAsync(ct);
        return user.ToResponse();
    }
}