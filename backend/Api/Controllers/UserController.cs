using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;
using Microsoft.EntityFrameworkCore;
using Api.Data;
using Api.DTOs;
using Api.DTOs.Mappings;
using Api.Services;
using System.IO.Compression;

namespace Api.Controllers;

[ApiController]
[Route("/api/user")]
[Authorize]
public class UserController(AppDatabaseContext db): ControllerBase
{
    private int CurrentUserId =>
        int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    [HttpDelete]
    public async Task<ActionResult> DeleteUserAccount(CancellationToken ct)
    {
        var deleted = await db.Users
                        .AsTracking()
                        .Where(u => u.Id == CurrentUserId)
                        .ExecuteDeleteAsync(ct);
        if(deleted != 1)
            return NotFound();
        await db.SaveChangesAsync(ct);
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
        req.ApplyTo(user);
        await db.SaveChangesAsync(ct);
        return user.ToResponse();
    }
}