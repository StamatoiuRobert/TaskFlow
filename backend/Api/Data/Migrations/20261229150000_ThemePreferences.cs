using Api.Data;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Api.Data.Migrations;

/// <summary>
/// Theme preferences: users.theme_id (e.g. "ocean"; null = default theme) and
/// users.theme_mode ("light", "dark" or "system"; null = not chosen yet).
/// </summary>
[DbContext(typeof(AppDatabaseContext))]
[Migration("20261229150000_ThemePreferences")]
public partial class ThemePreferences : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<string>(
            name: "theme_id",
            table: "users",
            type: "character varying(32)",
            maxLength: 32,
            nullable: true);

        migrationBuilder.AddColumn<string>(
            name: "theme_mode",
            table: "users",
            type: "character varying(8)",
            maxLength: 8,
            nullable: true);
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropColumn(
            name: "theme_mode",
            table: "users");

        migrationBuilder.DropColumn(
            name: "theme_id",
            table: "users");
    }
}
