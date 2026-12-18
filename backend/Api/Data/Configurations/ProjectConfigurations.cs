using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Api.Models;

namespace Api.Data.Configurations;

public class ProjectConfigs: IEntityTypeConfiguration<Project>
{
    public void Configure(EntityTypeBuilder<Project> e)
    {
        e.ToTable("projects");

        e.Property(p => p.Name).IsRequired().HasMaxLength(64);
        e.HasIndex(p => new { p.OwnerId, p.Name }).IsUnique();
        e.Property(p => p.Description).HasMaxLength(10000);
        e.Property(p => p.Color).HasMaxLength(7);

        e.ToTable(t => t.HasCheckConstraint(
            "ck_project_color_hex",
            "color ~ '^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$'"
        ));
        
        e.Property(p => p.CreatedAt).HasDefaultValueSql("now()");

        e.HasOne<User>()
         .WithMany()
         .HasForeignKey(p => p.OwnerId)
         .OnDelete(DeleteBehavior.Cascade);
    }
}