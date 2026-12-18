using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Api.Data.Migrations;

/// <inheritdoc />
public partial class _20261218104920_OwnerCascadeAndProjectNamePerOwner : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropForeignKey(
            name: "fk_task_items_users_owner_id",
            table: "task_items");

        migrationBuilder.DropIndex(
            name: "ix_projects_name",
            table: "projects");

        migrationBuilder.DropIndex(
            name: "ix_projects_owner_id",
            table: "projects");

        migrationBuilder.CreateIndex(
            name: "ix_projects_owner_id_name",
            table: "projects",
            columns: new[] { "owner_id", "name" },
            unique: true);

        migrationBuilder.AddForeignKey(
            name: "fk_task_items_users_owner_id",
            table: "task_items",
            column: "owner_id",
            principalTable: "users",
            principalColumn: "id",
            onDelete: ReferentialAction.Cascade);
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropForeignKey(
            name: "fk_task_items_users_owner_id",
            table: "task_items");

        migrationBuilder.DropIndex(
            name: "ix_projects_owner_id_name",
            table: "projects");

        migrationBuilder.CreateIndex(
            name: "ix_projects_name",
            table: "projects",
            column: "name",
            unique: true);

        migrationBuilder.CreateIndex(
            name: "ix_projects_owner_id",
            table: "projects",
            column: "owner_id");

        migrationBuilder.AddForeignKey(
            name: "fk_task_items_users_owner_id",
            table: "task_items",
            column: "owner_id",
            principalTable: "users",
            principalColumn: "id",
            onDelete: ReferentialAction.Restrict);
    }
}
