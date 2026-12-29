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

[ApiController]
[Route("api/projects")]
[Authorize]
public class ProjectsController(AppDatabaseContext db) : ControllerBase
{
    private int CurrentUserId =>
        int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    [HttpGet]
    public async Task<ActionResult<List<ProjectResponse>>> GetMyProjects(CancellationToken ct)
    {
        var projects = await db.Projects.AsNoTracking()
                                        .Where(proj => proj.OwnerId == CurrentUserId)
                                        .OrderBy(proj => proj.CreatedAt)
                                        .Select(p => p.ToResponse())
                                        .ToListAsync(ct);                       
        return projects;
    }

    [HttpGet("{ProjectId:int}")]
    public async Task<ActionResult<ProjectResponse>> GetProjectById(int ProjectId, CancellationToken ct)
    {
        var project = await db.Projects
                .AsNoTracking()
                .FirstOrDefaultAsync(project => project.Id == ProjectId && project.OwnerId == CurrentUserId, ct);

        if(project is null)
            return NotFound();
        else
            return project.ToResponse();
    }

    [HttpPost]
    public async Task<ActionResult<ProjectResponse>> CreateProject(CreateProjectRequest req, CancellationToken ct)
    {
        if (await db.Projects.AnyAsync(p => p.OwnerId == CurrentUserId && p.Name == req.Name.Trim(), ct))
            return Conflict("You already have a project with this name.");
        var project = req.ToEntity(CurrentUserId);
        await db.Projects.AddAsync(project, ct);
        await db.SaveChangesAsync(ct);
        return CreatedAtAction(nameof(GetProjectById), new {ProjectId = project.Id}, project.ToResponse());
    }

    [HttpPut("{ProjectId:int}")]
    public async Task<ActionResult<ProjectResponse>> ReplaceProject(int ProjectId, PutProjectRequest req, CancellationToken ct)
    {
        if (await db.Projects.AnyAsync(p => p.OwnerId == CurrentUserId && p.Name == req.Name.Trim() && p.Id != ProjectId, ct))
            return Conflict("You already have a project with this name.");
        var project = await db.Projects
                .AsTracking()
                .FirstOrDefaultAsync(project => project.Id == ProjectId && project.OwnerId == CurrentUserId, ct);
        if(project is null)
            return NotFound();

        req.ApplyTo(project);
        await db.SaveChangesAsync(ct);
        return project.ToResponse();
    }

    [HttpDelete("{ProjectId:int}")]
    public async Task<ActionResult> DeleteProject(int ProjectId, CancellationToken ct)
    {
        var deleted = await db.Projects
                .Where(p => p.Id == ProjectId && p.OwnerId == CurrentUserId)
                .ExecuteDeleteAsync(ct);
        if(deleted == 0) return NotFound();
        return NoContent();
    }

    [HttpGet("{ProjectId:int}/tasks")]
    public async Task<ActionResult<List<TaskItemResponse>>> GetTasksInProject(
        int ProjectId,
        [FromQuery] TaskItemStatus? status,
        [FromQuery] int? tagId,
        [FromQuery] TaskItemPriority? priority,
        [FromQuery] bool includeCompleted,   // also the done tasks whose timeout ran out
        CancellationToken ct
    )
    {
        var projectIsMine = await db.Projects
            .AnyAsync(p => p.Id == ProjectId && p.OwnerId == CurrentUserId, ct);

        if(!projectIsMine) return NotFound();

        var query = db.Tasks
            .AsNoTracking()
            .Where(t => t.ProjectId == ProjectId && t.OwnerId == CurrentUserId);
        if(!includeCompleted)
            query = query.Active();
        
        if(status is not null)
            query = query.Where(t => t.Status == status);
        if(tagId is not null)
            query = query.Where(t => db.TaskItemTags.Any( link => 
                link.TaskItemId == t.Id &&
                link.TagId      == tagId
            ));
        if(priority is not null)
            query = query.Where(t => t.Priority == priority);

        var tasks = await query
            .OrderBy(t => t.CreatedAt)
            .ToListAsync(ct);

        // Tag ids for all these tasks in ONE query (not one per task)
        var taskIds = tasks.Select(t => t.Id).ToList();
        var links = await db.TaskItemTags
            .AsNoTracking()
            .Where(l => taskIds.Contains(l.TaskItemId))
            .ToListAsync(ct);

        var tagsByTask = links
            .GroupBy(l => l.TaskItemId)
            .ToDictionary(g => g.Key, g => g.Select(l => l.TagId).ToList());

        return tasks
            .Select(t => t.ToResponse(tagsByTask.GetValueOrDefault(t.Id)))
            .ToList();
    }

    
}
