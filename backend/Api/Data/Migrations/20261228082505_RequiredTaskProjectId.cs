using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Api.Data.Migrations;

/// <inheritdoc />
public partial class _20261228082505_RequiredTaskProjectId : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        // Every task must belong to a project now: drop the ones that don't.
        // Their tag links and comments go with them (ON DELETE CASCADE).
        migrationBuilder.Sql("DELETE FROM task_items WHERE project_id IS NULL;");

        // No defaultValue: 0 is never a valid project id, so there must be no column default.
        migrationBuilder.AlterColumn<int>(
            name: "project_id",
            table: "task_items",
            type: "integer",
            nullable: false,
            oldClrType: typeof(int),
            oldType: "integer",
            oldNullable: true);
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AlterColumn<int>(
            name: "project_id",
            table: "task_items",
            type: "integer",
            nullable: true,
            oldClrType: typeof(int),
            oldType: "integer");
    }
}
