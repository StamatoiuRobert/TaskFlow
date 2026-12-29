using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Api.Models;

namespace Api.Data.Configurations;

public class TaskItemConfigs : IEntityTypeConfiguration<TaskItem>
{
    public void Configure(EntityTypeBuilder<TaskItem> e)
    {
        e.ToTable("task_items");

        e.Property(t => t.Name).IsRequired().HasMaxLength(128);
        e.Property(t => t.Description).HasMaxLength(10000);

        // Store enums as readable text ("InProgres") instead of 0/1/2
        e.Property(t => t.Status).HasConversion<string>().HasMaxLength(16);
        e.Property(t => t.Priority).HasConversion<string>().HasMaxLength(16);

        e.Property(t => t.CreatedAt).HasDefaultValueSql("now()");

        // Task belongs to a project: delete project → delete its tasks
        e.HasOne<Project>()
        .WithMany()
        .HasForeignKey(t => t.ProjectId)
        .IsRequired()
        .OnDelete(DeleteBehavior.Cascade);

        // Task owner: can't delete a user who still owns tasks
        e.HasOne<User>()
        .WithMany()
        .HasForeignKey(t => t.OwnerId)
        .OnDelete(DeleteBehavior.Cascade);

        // Many-to-many with Tag is configured in TaskItemTagConfigs

        // Common filters: tasks of a project by status
        e.HasIndex(t => new { t.ProjectId, t.Status });

        // ExpiresAt in the past = "completed": hidden from the board and search (see TaskQueries.Active),
        // but kept, so "Show completed" can list them and they can be revived.
        e.HasIndex(t => t.ExpiresAt);
    }
}
