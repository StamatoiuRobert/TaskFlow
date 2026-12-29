using Api.Data;
using Microsoft.EntityFrameworkCore;

namespace Api.Services;

/// <summary>
/// Deletes done tasks whose "done tasks timeout" ran out (TaskItem.ExpiresAt in the past).
/// They are already invisible the moment they expire (query filter in TaskItemConfigs);
/// this only removes the rows, with their tag links and comments (ON DELETE CASCADE).
/// </summary>
public class TaskCleanupService(IServiceScopeFactory scopes, ILogger<TaskCleanupService> logger) : BackgroundService
{
    private static readonly TimeSpan Interval = TimeSpan.FromMinutes(5);

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        using var timer = new PeriodicTimer(Interval);
        do
        {
            try
            {
                // The DbContext is scoped: one fresh scope per run
                await using var scope = scopes.CreateAsyncScope();
                var db = scope.ServiceProvider.GetRequiredService<AppDatabaseContext>();

                var deleted = await db.Tasks
                    .IgnoreQueryFilters()   // the filter hides exactly the rows we want here
                    .Where(t => t.ExpiresAt != null && t.ExpiresAt <= DateTimeOffset.UtcNow)
                    .ExecuteDeleteAsync(stoppingToken);

                if (deleted > 0)
                    logger.LogInformation("Deleted {Count} expired done task(s)", deleted);
            }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
            {
                break;
            }
            catch (Exception err)
            {
                // Keep running: the tasks stay hidden anyway, the next run tries again
                logger.LogWarning(err, "Expired task cleanup failed");
            }
        }
        while (await timer.WaitForNextTickAsync(stoppingToken));
    }
}
