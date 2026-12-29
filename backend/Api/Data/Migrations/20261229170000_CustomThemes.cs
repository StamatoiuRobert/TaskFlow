using Api.Data;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Api.Data.Migrations;

/// <summary>
/// Imported themes: users.custom_themes, a JSON array of theme files (null = none).
/// </summary>
[DbContext(typeof(AppDatabaseContext))]
[Migration("20261229170000_CustomThemes")]
public partial class CustomThemes : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<string>(
            name: "custom_themes",
            table: "users",
            type: "text",
            nullable: true);
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropColumn(
            name: "custom_themes",
            table: "users");
    }
}
