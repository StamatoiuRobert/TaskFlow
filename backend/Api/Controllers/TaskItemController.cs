using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
using Api.Data;
using Api.DTOs;
using Api.DTOs.Mappings;
using Api.Models;

namespace Api.Controllers;

[Authorize]
[ApiController]
[Route("api/tasks")]
public class TaskItemController(AppDatabaseContext db): ControllerBase
{
    private int CurrentUserId =>
        int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    // GET /api/tasks?q=login&projectId=3
    // Search the caller's tasks by name and description (case-insensitive, matches anywhere),
    // across all projects or just one. Newest first, at most SearchLimit results.
    private const int SearchLimit = 100;

    [HttpGet]
    public async Task<ActionResult<List<TaskItemResponse>>> SearchTasks(
        [FromQuery] string? q,
        [FromQuery] int? projectId,
        CancellationToken ct)
    {
        var text = q?.Trim() ?? "";
        if(text.Length == 0) return new List<TaskItemResponse>();
        if(text.Length > 128) text = text[..128];

        // Escape LIKE's wildcards so "50%" or "a_b" are searched literally
        var pattern = "%" + text.Replace(@"\", @"\\").Replace("%", @"\%").Replace("_", @"\_") + "%";

        var query = db.Tasks
            .AsNoTracking()
            .Where(t => t.OwnerId == CurrentUserId)
            .Active()   // completed (timed-out) tasks aren't searched
            .Where(t => EF.Functions.ILike(t.Name, pattern, @"\") || EF.Functions.ILike(t.Description, pattern, @"\"));
        if(projectId is not null)
            query = query.Where(t => t.ProjectId == projectId);

        var tasks = await query
            .OrderByDescending(t => t.CreatedAt)
            .Take(SearchLimit)
            .ToListAsync(ct);

        // Tag ids for all results in one query
        var taskIds = tasks.Select(t => t.Id).ToList();
        var tagsByTask = (await db.TaskItemTags
                .AsNoTracking()
                .Where(l => taskIds.Contains(l.TaskItemId))
                .ToListAsync(ct))
            .GroupBy(l => l.TaskItemId)
            .ToDictionary(g => g.Key, g => g.Select(l => l.TagId).ToList());

        return tasks.Select(t => t.ToResponse(tagsByTask.GetValueOrDefault(t.Id))).ToList();
    }

    [HttpGet("{taskId:int}")]
    public async Task<ActionResult<TaskItemResponse>> GetTaskById(int taskId, CancellationToken ct)
    {
        var taskItem = await db.Tasks
                .AsNoTracking()
                .FirstOrDefaultAsync(t => t.Id == taskId && t.OwnerId == CurrentUserId, ct);
        if(taskItem is null) return NotFound();

        return taskItem.ToResponse(
            tagIds:     await LoadTagIds(taskItem.Id, ct),
            commentIds: await LoadCommentIds(taskItem.Id, ct)
        );
    }

    [HttpPost]
    public async Task<ActionResult<TaskItemResponse>> CreateTaskItem(CreateTaskItemRequest req, CancellationToken ct)
    {
        // A task may only be put into one of the caller's own projects
        if(!await db.Projects.AnyAsync(p => p.Id == req.ProjectId && p.OwnerId == CurrentUserId, ct))
            return NotFound("Project not found.");

        var tagIds = req.TagIds?.Distinct().ToList() ?? [];
        if(!await AllTagsExist(tagIds, ct))
            return BadRequest("One or more tags do not exist.");

        // Task + its tag links are saved together, or not at all
        await using var transaction = await db.Database.BeginTransactionAsync(ct);

        var taskItem = req.ToEntity(ownerId: CurrentUserId);
        taskItem.UpdateExpiry(previous: null, await LoadDoneTimeout(ct));
        db.Tasks.Add(taskItem);
        await db.SaveChangesAsync(ct);                       // taskItem.Id is filled in here

        db.TaskItemTags.AddRange(tagIds.ToTagLinks(taskItem.Id));
        await db.SaveChangesAsync(ct);

        await transaction.CommitAsync(ct);

        return CreatedAtAction(nameof(GetTaskById), new { taskId = taskItem.Id }, taskItem.ToResponse(tagIds: tagIds));
    }

    [HttpPut("{taskId:int}")]
    public async Task<ActionResult<TaskItemResponse>> ReplaceTask(int taskId, UpdateTaskItemRequest req, CancellationToken ct)
    {
        var taskItem = await db.Tasks
                .FirstOrDefaultAsync(t => t.Id == taskId && t.OwnerId == CurrentUserId, ct);
        if(taskItem is null) return NotFound();

        var tagIds = req.TagIds.Distinct().ToList();
        if(!await AllTagsExist(tagIds, ct))
            return BadRequest("One or more tags do not exist.");

        await using var transaction = await db.Database.BeginTransactionAsync(ct);

        var previous = taskItem.Status;
        req.ApplyTo(taskItem);
        taskItem.UpdateExpiry(previous, await LoadDoneTimeout(ct));
        await db.SaveChangesAsync(ct);

        // PUT replaces the whole tag set: drop the old links, insert the new ones
        await db.TaskItemTags
                .Where(link => link.TaskItemId == taskItem.Id)
                .ExecuteDeleteAsync(ct);
        db.TaskItemTags.AddRange(tagIds.ToTagLinks(taskItem.Id));
        await db.SaveChangesAsync(ct);

        await transaction.CommitAsync(ct);

        return taskItem.ToResponse(
            tagIds:     tagIds,
            commentIds: await LoadCommentIds(taskItem.Id, ct)
        );
    }

    [HttpPatch("{taskId:int}/status")]
    public async Task<ActionResult<TaskItemResponse>> PatchTaskStatus(int taskId, UpdateTaskItemStatusRequest req, CancellationToken ct)
    {
        var taskItem = await db.Tasks
                .FirstOrDefaultAsync(t => t.Id == taskId && t.OwnerId == CurrentUserId, ct);
        if(taskItem is null) return NotFound();

        var previous = taskItem.Status;
        req.ApplyTo(taskItem);
        taskItem.UpdateExpiry(previous, await LoadDoneTimeout(ct));
        await db.SaveChangesAsync(ct);

        return taskItem.ToResponse(
            tagIds:     await LoadTagIds(taskItem.Id, ct),
            commentIds: await LoadCommentIds(taskItem.Id, ct)
        );
    }

    [HttpPatch("{taskId:int}/project")]
    public async Task<ActionResult<TaskItemResponse>> PatchTaskProject(int taskId, UpdateTaskItemProjectRequest req, CancellationToken ct)
    {
        var taskItem = await db.Tasks
                .FirstOrDefaultAsync(t => t.Id == taskId && t.OwnerId == CurrentUserId, ct);
        if(taskItem is null) return NotFound();

        if(!await db.Projects.AnyAsync(p => p.Id == req.ProjectId && p.OwnerId == CurrentUserId, ct))
            return BadRequest("Project does not exist.");

        taskItem.ProjectId = req.ProjectId!.Value;
        await db.SaveChangesAsync(ct);

        return taskItem.ToResponse(
            tagIds:     await LoadTagIds(taskItem.Id, ct),
            commentIds: await LoadCommentIds(taskItem.Id, ct)
        );
    }

    [HttpDelete("{taskId:int}")]
    public async Task<ActionResult> DeleteTask(int taskId, CancellationToken ct)
    {
        var deleted = await db.Tasks
                .Where(t => t.Id == taskId && t.OwnerId == CurrentUserId)
                .ExecuteDeleteAsync(ct);
        if(deleted == 0) return NotFound();
        return NoContent();
    }

    [HttpPost("{taskId:int}/tags/{tagId:int}")]
    public async Task<ActionResult> AttachTagAtTask(int taskId, int tagId, CancellationToken ct)
    {
        var task = await db.Tasks
                    .FirstOrDefaultAsync(t => t.Id == taskId && 
                                         t.OwnerId == CurrentUserId, ct);
        var tag = await db.Tags
                    .FirstOrDefaultAsync(t => t.Id == tagId, ct);
        
        if(task is null)
            return NotFound();
        if(tag is null)
            return NotFound();

        if(await db.TaskItemTags.AnyAsync(
            link => link.TagId == tagId && link.TaskItemId == taskId, ct
        ))
        {
            return NoContent();
        }
        db.TaskItemTags.Add(
            new TaskItemTag {TaskItemId = taskId, TagId = tagId}
        );
        await db.SaveChangesAsync(ct);
        return NoContent();
    }

    [HttpDelete("{taskId:int}/tags/{tagId:int}")]
    public async Task<ActionResult> DetachTagAtTask(int taskId, int tagId, CancellationToken ct)
    {
        var task = await db.Tasks
                    .FirstOrDefaultAsync(t => t.Id == taskId &&
                                         t.OwnerId == CurrentUserId, ct);
        var tag = await db.Tags
                    .FirstOrDefaultAsync(t => t.Id == tagId, ct);
        
        if(task is null || tag is null)
        {
            return NotFound();
        }

        var deleted = await db.TaskItemTags
                        .Where(link => link.TagId == tagId && link.TaskItemId == taskId)
                        .ExecuteDeleteAsync(ct);
        if(deleted == 0)
            return NotFound();
        return NoContent();
    } 

    [HttpPost("{taskId:int}/comments")]
    public async Task<ActionResult<CommentResponse>> AttachCommentToTask(int taskId, CreateCommentRequest req, CancellationToken ct)
    {
        var task = await db.Tasks
                        .FirstOrDefaultAsync(t => t.Id == taskId &&
                                             t.OwnerId == CurrentUserId,
                                             ct);
        if(task is null)
            return NotFound();
        var comment = req.ToEntity(taskItemId: task.Id, authorId: CurrentUserId);
        db.Comments.Add(comment);
        await db.SaveChangesAsync(ct);
        return StatusCode(StatusCodes.Status201Created, comment.ToResponse());
    }

    [HttpGet("{taskId:int}/tags")]
    public async Task<ActionResult<List<TagResponse>>> GetTaskTags(int taskId, CancellationToken ct)
    {
        if((await db.Tasks.FirstOrDefaultAsync(t => t.Id == taskId, ct))?.OwnerId != CurrentUserId)
            return NotFound();
        
        var tagIds = await LoadTagIds(taskId, ct);

        var tags = await db.Tags
            .Where(t => tagIds.Contains(t.Id))
            .ToListAsync(ct);

        return tags.Select(t => t.ToResponse())
                   .OrderBy(t => t.Name)
                   .ToList();
    }

    [HttpGet("{taskId:int}/comments")]
    public async Task<ActionResult<List<CommentResponse>>> GetTaskComments(int taskId, CancellationToken ct)
    {
        if((await db.Tasks.FirstOrDefaultAsync(t => t.Id == taskId, ct))?.OwnerId != CurrentUserId)
            return NotFound();
        
        var commentIds = await LoadCommentIds(taskId, ct);

        var comments = await db.Comments
            .Where(c => commentIds.Contains(c.Id))
            .ToListAsync(ct);
        
        return comments.Select(c => c.ToResponse())
                       .OrderBy(c => c.CreatedAt)
                       .ToList();
    }

    // ── helpers ─────────────────────────────────────────────

    private Task<List<int>> LoadTagIds(int taskId, CancellationToken ct) =>
        db.TaskItemTags
          .Where(link => link.TaskItemId == taskId)
          .Select(link => link.TagId)
          .ToListAsync(ct);

    private Task<List<int>> LoadCommentIds(int taskId, CancellationToken ct) =>
        db.Comments
          .Where(c => c.TaskItemId == taskId)
          .Select(c => c.Id)
          .ToListAsync(ct);

    // Unknown tag ids would otherwise fail on the foreign key as a 500
    // The owner's "done tasks timeout" preference, in minutes (null: never delete)
    private async Task<int?> LoadDoneTimeout(CancellationToken ct) =>
        await db.Users
            .Where(u => u.Id == CurrentUserId)
            .Select(u => u.DoneTaskTimeoutMinutes)
            .FirstOrDefaultAsync(ct);

    private async Task<bool> AllTagsExist(List<int> distinctTagIds, CancellationToken ct) =>
        distinctTagIds.Count == 0 ||
        await db.Tags.CountAsync(t => distinctTagIds.Contains(t.Id), ct) == distinctTagIds.Count;
}
