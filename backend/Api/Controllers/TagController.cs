using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
using Api.Data;
using Api.DTOs;
using Api.DTOs.Mappings;
using Api.Services;
using Api.Models;

namespace Api.Controllers;

[Authorize]
[ApiController]
[Route("/api/tags")]
public class TagController(AppDatabaseContext db): ControllerBase
{
    private int CurrentUserId =>
        int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
    
    [HttpGet]
    public async Task<ActionResult<List<TagResponse>>> GetAllTags(CancellationToken ct)
    {
        return await db.Tags
                    .Select(tag => tag.ToResponse())
                    .ToListAsync(ct);
    }

    [HttpPost]
    public async Task<ActionResult<TagResponse>> CreateTag(CreateTagRequest req, CancellationToken ct)
    {
        if(await db.Tags.AnyAsync(t => t.Name == req.Name))
            return Conflict("tag with this name already exists");
        var tag = req.ToEntity();
        db.Tags.Add(tag);
        await db.SaveChangesAsync(ct);
        return StatusCode(StatusCodes.Status201Created, tag.ToResponse());
    }

    // PATCH: only the fields sent (non-null) change. Tags are shared by all users.
    [HttpPatch("{tagId:int}")]
    public async Task<ActionResult<TagResponse>> UpdateTag(int tagId, UpdateTagRequest req, CancellationToken ct)
    {
        if(req.Name is not null &&
           await db.Tags.AnyAsync(t => t.Name == req.Name.Trim() && t.Id != tagId, ct))
            return Conflict("tag with this name already exists");

        var tag = await db.Tags
                    .AsTracking()
                    .FirstOrDefaultAsync(t => t.Id == tagId, ct);
        if(tag is null) return NotFound();

        req.ApplyTo(tag);
        await db.SaveChangesAsync(ct);
        return tag.ToResponse();
    }

    // Deletes the tag everywhere: its links to tasks go with it (ON DELETE CASCADE).
    // Tags are shared by all users, so this removes it from their tasks too.
    [HttpDelete("{tagId:int}")]
    public async Task<ActionResult> DeleteTag(int tagId, CancellationToken ct)
    {
        var deleted = await db.Tags
                .Where(t => t.Id == tagId)
                .ExecuteDeleteAsync(ct);
        if(deleted == 0) return NotFound();
        return NoContent();
    }
}