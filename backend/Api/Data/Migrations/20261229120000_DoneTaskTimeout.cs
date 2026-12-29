using System;
using Api.Data;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Api.Data.Migrations;

/// <summary>
/// "Done tasks timeout": users.done_task_timeout_minutes (the preference, null = never) and
/// task_items.expires_at (when a done task disappears; null = never). Existing tasks get no expiry.
/// </summary>
[DbContext(typeof(AppDatabaseContext))]
[Migration("20261229120000_DoneTaskTimeout")]
public partial class DoneTaskTimeout : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<int>(
            name: "done_task_timeout_minutes",
            table: "users",
            type: "integer",
            nullable: true);

        migrationBuilder.AddColumn<DateTimeOffset>(
            name: "expires_at",
            table: "task_items",
            type: "timestamp with time zone",
            nullable: true);

        migrationBuilder.CreateIndex(
            name: "ix_task_items_expires_at",
            table: "task_items",
            column: "expires_at");
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropIndex(
            name: "ix_task_items_expires_at",
            table: "task_items");

        migrationBuilder.DropColumn(
            name: "expires_at",
            table: "task_items");

        migrationBuilder.DropColumn(
            name: "done_task_timeout_minutes",
            table: "users");
    }
}
