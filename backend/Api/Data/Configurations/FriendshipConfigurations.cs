using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Api.Models;

namespace Api.Data.Configurations;

public class FriendshipConfigs : IEntityTypeConfiguration<Friendship>
{
    public void Configure(EntityTypeBuilder<Friendship> e)
    {
        e.ToTable("friendships");

        e.Property(f => f.Status).HasConversion<string>().HasMaxLength(16);
        e.Property(f => f.CreatedAt).HasDefaultValueSql("now()");

        // No friending yourself. The reverse pair (B asks A after A asked B) is checked in code.
        e.ToTable(t => t.HasCheckConstraint(
            "ck_friendship_not_self",
            "requester_id <> addressee_id"
        ));
        e.HasIndex(f => new { f.RequesterId, f.AddresseeId }).IsUnique();
        e.HasIndex(f => f.AddresseeId);

        // Delete a user → delete their friendships and requests
        e.HasOne<User>()
        .WithMany()
        .HasForeignKey(f => f.RequesterId)
        .OnDelete(DeleteBehavior.Cascade);

        e.HasOne<User>()
        .WithMany()
        .HasForeignKey(f => f.AddresseeId)
        .OnDelete(DeleteBehavior.Cascade);
    }
}
