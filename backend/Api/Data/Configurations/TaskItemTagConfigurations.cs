using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Api.Models;

namespace Api.Data.Configurations;

public class TaskItemTagConfigs : IEntityTypeConfiguration<TaskItemTag>
{
    public void Configure(EntityTypeBuilder<TaskItemTag> e)
    {
        e.ToTable("task_item_tags");

        e.HasKey(x => new { x.TaskItemId, x.TagId });

        // Delete task → remove its tag links
        e.HasOne<TaskItem>()
        .WithMany()
        .HasForeignKey(x => x.TaskItemId)
        .OnDelete(DeleteBehavior.Cascade);

        // Delete tag → remove its task links
        e.HasOne<Tag>()
        .WithMany()
        .HasForeignKey(x => x.TagId)
        .OnDelete(DeleteBehavior.Cascade);
    }
}
