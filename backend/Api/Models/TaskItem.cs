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
    public int? ProjectId {get; set;} = null;
    public int OwnerId {get; set;}
}