using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Api.Models;

namespace Api.Data.Configurations;

public class TagConfigs : IEntityTypeConfiguration<Tag>
{
    public void Configure(EntityTypeBuilder<Tag> e)
    {
        e.ToTable("tags");

        e.Property(t => t.Name).IsRequired().HasMaxLength(32);
        e.HasIndex(t => t.Name).IsUnique();

        e.Property(t => t.Color).HasMaxLength(7);
        e.ToTable(t => t.HasCheckConstraint(
            "ck_tag_color_hex",
            "color ~ '^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$'"
        ));

        // The many-to-many with TaskItem is configured in TaskItemTagConfigs
    }
}
