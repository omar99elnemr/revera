using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Reserva.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddReservationTagsAndGuestTagDefinitionLink : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<Guid>(
                name: "tag_definition_id",
                table: "guest_tags",
                type: "uuid",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "reservation_tags",
                columns: table => new
                {
                    tag_id = table.Column<Guid>(type: "uuid", nullable: false, defaultValueSql: "gen_random_uuid()"),
                    reservation_id = table.Column<Guid>(type: "uuid", nullable: false),
                    tag_definition_id = table.Column<Guid>(type: "uuid", nullable: false),
                    created_by = table.Column<Guid>(type: "uuid", nullable: false),
                    created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_reservation_tags", x => x.tag_id);
                    table.ForeignKey(
                        name: "FK_reservation_tags_TagDefinitions_tag_definition_id",
                        column: x => x.tag_definition_id,
                        principalTable: "TagDefinitions",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_reservation_tags_reservations_reservation_id",
                        column: x => x.reservation_id,
                        principalTable: "reservations",
                        principalColumn: "reservation_id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_guest_tags_tag_definition_id",
                table: "guest_tags",
                column: "tag_definition_id");

            migrationBuilder.CreateIndex(
                name: "IX_reservation_tags_reservation_id_tag_definition_id",
                table: "reservation_tags",
                columns: new[] { "reservation_id", "tag_definition_id" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_reservation_tags_tag_definition_id",
                table: "reservation_tags",
                column: "tag_definition_id");

            migrationBuilder.AddForeignKey(
                name: "FK_guest_tags_TagDefinitions_tag_definition_id",
                table: "guest_tags",
                column: "tag_definition_id",
                principalTable: "TagDefinitions",
                principalColumn: "Id",
                onDelete: ReferentialAction.SetNull);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_guest_tags_TagDefinitions_tag_definition_id",
                table: "guest_tags");

            migrationBuilder.DropTable(
                name: "reservation_tags");

            migrationBuilder.DropIndex(
                name: "IX_guest_tags_tag_definition_id",
                table: "guest_tags");

            migrationBuilder.DropColumn(
                name: "tag_definition_id",
                table: "guest_tags");
        }
    }
}
