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

}