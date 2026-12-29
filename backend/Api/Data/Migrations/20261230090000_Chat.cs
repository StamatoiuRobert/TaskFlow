using System;
using Api.Data;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace Api.Data.Migrations;

/// <summary>
/// Friends and chat: friendships (requests and accepted friends) and messages.
/// </summary>
[DbContext(typeof(AppDatabaseContext))]
[Migration("20261230090000_Chat")]
public partial class Chat : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.CreateTable(
            name: "friendships",
            columns: table => new
            {
                id = table.Column<int>(type: "integer", nullable: false)
                    .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                requester_id = table.Column<int>(type: "integer", nullable: false),
                addressee_id = table.Column<int>(type: "integer", nullable: false),
                status = table.Column<string>(type: "character varying(16)", maxLength: 16, nullable: false),
                created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false, defaultValueSql: "now()"),
                accepted_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("pk_friendships", x => x.id);
                table.CheckConstraint("ck_friendship_not_self", "requester_id <> addressee_id");
                table.ForeignKey(
                    name: "fk_friendships_users_addressee_id",
                    column: x => x.addressee_id,
                    principalTable: "users",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
                table.ForeignKey(
                    name: "fk_friendships_users_requester_id",
                    column: x => x.requester_id,
                    principalTable: "users",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "messages",
            columns: table => new
            {
                id = table.Column<long>(type: "bigint", nullable: false)
                    .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                sender_id = table.Column<int>(type: "integer", nullable: false),
                recipient_id = table.Column<int>(type: "integer", nullable: false),
                text = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: false),
                created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false, defaultValueSql: "now()"),
                read_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("pk_messages", x => x.id);
                table.CheckConstraint("ck_message_text_not_empty", "length(trim(text)) > 0");
                table.ForeignKey(
                    name: "fk_messages_users_recipient_id",
                    column: x => x.recipient_id,
                    principalTable: "users",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
                table.ForeignKey(
                    name: "fk_messages_users_sender_id",
                    column: x => x.sender_id,
                    principalTable: "users",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateIndex(
            name: "ix_friendships_addressee_id",
            table: "friendships",
            column: "addressee_id");

        migrationBuilder.CreateIndex(
            name: "ix_friendships_requester_id_addressee_id",
            table: "friendships",
            columns: new[] { "requester_id", "addressee_id" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "ix_messages_recipient_id_read_at",
            table: "messages",
            columns: new[] { "recipient_id", "read_at" });

        migrationBuilder.CreateIndex(
            name: "ix_messages_sender_id_recipient_id_id",
            table: "messages",
            columns: new[] { "sender_id", "recipient_id", "id" });
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropTable(name: "messages");
        migrationBuilder.DropTable(name: "friendships");
    }
}
