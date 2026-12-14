using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Api.Models;

namespace Api.Data.Configurations;

public class CommentConfigs : IEntityTypeConfiguration<Comment>
{
    public void Configure(EntityTypeBuilder<Comment> e)
    {
        e.ToTable("comments");

        e.Property(c => c.Text).IsRequired().HasMaxLength(4000);
        e.ToTable(t => t.HasCheckConstraint(
            "ck_comment_text_not_empty",
            "length(trim(text)) > 0"
        ));

        e.Property(c => c.CreatedAt).HasDefaultValueSql("now()");

        // Comment belongs to a task: delete task → delete its comments
        e.HasOne<TaskItem>()
        .WithMany()
        .HasForeignKey(c => c.TaskItemId)
        .OnDelete(DeleteBehavior.Cascade);

        // Comment author: delete user → delete their comments
        e.HasOne<User>()
        .WithMany()
        .HasForeignKey(c => c.AuthorId)
        .OnDelete(DeleteBehavior.Cascade);

        // Comments of a task, newest first
        e.HasIndex(c => new { c.TaskItemId, c.CreatedAt });
    }
}
