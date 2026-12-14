namespace Api.Models;

public class Comment
{
    public int Id{get; set;}
    public string Text{get; set;} = string.Empty;
    public DateTimeOffset CreatedAt{get; set;} = DateTimeOffset.UtcNow;
    public int TaskItemId{get; set;}
    public int AuthorId{get; set;}
}