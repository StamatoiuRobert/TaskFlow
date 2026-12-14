namespace Api.Models;

// Join entity for the TaskItem <-> Tag many-to-many relationship
public class TaskItemTag
{
    public int TaskItemId {get; set;}
    public int TagId {get; set;}
}
