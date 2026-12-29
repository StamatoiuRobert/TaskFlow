namespace Api.Models;

public class TaskItem
{
    public int Id {get; set;}
    public string Name {get; set;} = string.Empty;
    public string Description {get; set;} = string.Empty;
    public TaskItemStatus Status {get; set;}
    public TaskItemPriority Priority { get; set;}
    public DateTimeOffset? DueDate {get; set;} = null;
    public DateTimeOffset CreatedAt{get; set;} = DateTimeOffset.UtcNow;
    public int ProjectId {get; set;}
    public int OwnerId {get; set;}
    // Set when the task becomes Done (now + the owner's "done tasks timeout"), cleared when it leaves Done.
    // Null: kept forever. Once it passes, the task is hidden everywhere and the cleanup job deletes it.
    public DateTimeOffset? ExpiresAt {get; set;}
}