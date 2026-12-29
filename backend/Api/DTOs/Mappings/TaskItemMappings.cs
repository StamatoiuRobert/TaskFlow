using Api.Models;

namespace Api.DTOs.Mappings;

public static class TaskItemMappings
{
    // Tags and comments live in other tables, so the caller loads their ids and passes them in.
    public static TaskItemResponse ToResponse(this TaskItem t, IEnumerable<int>? tagIds = null, IEnumerable<int>? commentIds = null) =>
        new(t.Id, t.Name, t.Description, t.Status, t.Priority, t.DueDate, t.CreatedAt,
            t.ProjectId, t.OwnerId, tagIds?.ToList() ?? [], commentIds?.ToList() ?? [], t.ExpiresAt);

    // No Id: the database generates it, and EF fills task.Id after SaveChangesAsync().
    // ownerId comes from the logged-in user. The controller checks ProjectId belongs to them first.
    // TagIds are not applied here: after saving, add the links with ToTagLinks(task.Id).
    public static TaskItem ToEntity(this CreateTaskItemRequest r, int ownerId) => new()
    {
        Name = r.Name.Trim(),
        Description = r.Description?.Trim() ?? string.Empty,
        Status = r.Status,
        Priority = r.Priority,
        DueDate = r.DueDate,
        ProjectId = r.ProjectId!.Value,   // [Required] guarantees it has a value
        OwnerId = ownerId,
    };

    // PATCH status: only the status changes. [Required] guarantees it has a value.
    public static void ApplyTo(this UpdateTaskItemStatusRequest r, TaskItem t)
    {
        t.Status = r.Status!.Value;
    }

    // PUT: every editable field is replaced. TagIds are not applied here: the controller replaces the links.
    public static void ApplyTo(this UpdateTaskItemRequest r, TaskItem t)
    {
        t.Name = r.Name.Trim();
        t.Description = r.Description?.Trim() ?? string.Empty;
        t.Status = r.Status!.Value;
        t.Priority = r.Priority!.Value;
        t.DueDate = r.DueDate;
    }

    // Call after the status may have changed. previous: the status before (null for a new task).
    // Becoming Done starts the countdown; leaving Done stops it; staying Done keeps the running one.
    public static void UpdateExpiry(this TaskItem t, TaskItemStatus? previous, int? doneTimeoutMinutes)
    {
        if (t.Status != TaskItemStatus.Done)
            t.ExpiresAt = null;
        else if (previous != TaskItemStatus.Done || t.ExpiresAt <= DateTimeOffset.UtcNow)
            // Becoming Done, or saving a completed task as Done again (revives it): a fresh countdown
            t.ExpiresAt = doneTimeoutMinutes is int m ? DateTimeOffset.UtcNow.AddMinutes(m) : null;
    }

    // Tag ids -> join rows for one task. Duplicates are dropped so the composite key isn't violated.
    public static List<TaskItemTag> ToTagLinks(this IEnumerable<int>? tagIds, int taskItemId) =>
        (tagIds ?? []).Distinct()
            .Select(tagId => new TaskItemTag { TaskItemId = taskItemId, TagId = tagId })
            .ToList();
}
