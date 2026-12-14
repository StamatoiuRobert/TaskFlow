using System.ComponentModel.DataAnnotations;
using Api.Models;

namespace Api.DTOs;

// OwnerId comes from the logged-in user, never from the client.
// ProjectId is optional: a task may exist without a project. When sent, it must be one of the caller's projects.
public record CreateTaskItemRequest(
    [Required, MaxLength(128)] string Name,
    [MaxLength(10000)] string? Description = null,
    TaskItemStatus Status = TaskItemStatus.Todo,
    TaskItemPriority Priority = TaskItemPriority.Medium,
    DateTimeOffset? DueDate = null,
    int? ProjectId = null,
    ICollection<int>? TagIds = null
);

// PATCH /api/tasks/{id}/status: changes only the status.
// Nullable + [Required] so a missing "status" is a 400 instead of silently becoming Todo.
public record UpdateTaskItemStatusRequest(
    [Required] TaskItemStatus? Status
);

// PUT /api/tasks/{id}: replaces every editable field.
// Description null → empty; DueDate null → no due date; TagIds replaces the whole tag set ([] removes all).
public record ReplaceTaskItemRequest(
    [Required, MaxLength(128)] string Name,
    [MaxLength(10000)] string? Description,
    [Required] TaskItemStatus? Status,
    [Required] TaskItemPriority? Priority,
    DateTimeOffset? DueDate,
    [Required] ICollection<int> TagIds
);

public record TaskItemResponse(
    int Id,
    string Name,
    string Description,
    TaskItemStatus Status,
    TaskItemPriority Priority,
    DateTimeOffset? DueDate,
    DateTimeOffset CreatedAt,
    int? ProjectId,
    int OwnerId,
    IReadOnlyList<int> TagIds,
    IReadOnlyList<int> CommentIds
);
