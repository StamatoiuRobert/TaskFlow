using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Api.Models;

namespace Api.Data.Configurations;

public class MessageConfigs : IEntityTypeConfiguration<Message>
{
    public void Configure(EntityTypeBuilder<Message> e)
    {
        e.ToTable("messages");

        e.Property(m => m.Text).IsRequired().HasMaxLength(2000);
        e.ToTable(t => t.HasCheckConstraint(
            "ck_message_text_not_empty",
            "length(trim(text)) > 0"
        ));

        e.Property(m => m.CreatedAt).HasDefaultValueSql("now()");

        // Delete a user → delete the messages they sent and received
        e.HasOne<User>()
        .WithMany()
        .HasForeignKey(m => m.SenderId)
        .OnDelete(DeleteBehavior.Cascade);

        e.HasOne<User>()
        .WithMany()
        .HasForeignKey(m => m.RecipientId)
        .OnDelete(DeleteBehavior.Cascade);

        // One direction of a conversation, in order (a chat reads both directions)
        e.HasIndex(m => new { m.SenderId, m.RecipientId, m.Id });
        // Unread messages per user
        e.HasIndex(m => new { m.RecipientId, m.ReadAt });
    }
}
