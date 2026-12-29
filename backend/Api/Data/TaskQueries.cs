using Api.Models;

namespace Api.Data;

public static class TaskQueries
{
    /// <summary>
    /// Tasks still on the board: not completed. A done task whose timeout ran out (ExpiresAt in the
    /// past) is "completed": kept, but only listed when asked for ("Show completed").
    /// EF turns UtcNow into the database's now(), so this is evaluated at query time.
    /// </summary>
    public static IQueryable<TaskItem> Active(this IQueryable<TaskItem> tasks) =>
        tasks.Where(t => t.ExpiresAt == null || t.ExpiresAt > DateTimeOffset.UtcNow);
}
