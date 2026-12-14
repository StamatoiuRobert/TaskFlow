namespace Api.Models;

public class Project
{
    public int Id {get; set;}
    public string Name {get; set;} = string.Empty;
    public string Description {get; set;} = string.Empty;
    public string Color {get; set;} = "#fff";
    public DateTimeOffset CreatedAt {get; set;} = DateTimeOffset.UtcNow;
    public int OwnerId {get; set;}
};