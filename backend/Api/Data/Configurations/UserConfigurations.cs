using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Api.Models;

namespace Api.Data.Configurations;

public class UserConfigs: IEntityTypeConfiguration<User>
{
    public void Configure(EntityTypeBuilder<User> e)
    {
        e.ToTable("users");

        e.Property(u => u.Email).IsRequired().HasMaxLength(64);
        e.HasIndex(u => u.Email).IsUnique();
        e.Property(u => u.FullName).HasMaxLength(100);
        
        e.Property(u => u.CreatedAt).HasDefaultValueSql("now()");

        e.Property(u => u.PasswordHash).IsRequired();
        e.Property(u => u.AvatarUrl).HasColumnType("text");
        e.Property(u => u.ThemeId).HasMaxLength(32);
        e.Property(u => u.ThemeMode).HasMaxLength(8);
        e.Property(u => u.CustomThemes).HasColumnType("text");
    }
}