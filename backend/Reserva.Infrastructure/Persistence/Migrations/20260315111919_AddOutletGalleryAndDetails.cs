using System.Collections.Generic;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Reserva.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddOutletGalleryAndDetails : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.RenameColumn(
                name: "Slug",
                table: "outlets",
                newName: "slug");

            migrationBuilder.RenameColumn(
                name: "Description",
                table: "outlets",
                newName: "description");

            migrationBuilder.RenameColumn(
                name: "CoverImageUrl",
                table: "outlets",
                newName: "cover_image_url");

            migrationBuilder.RenameColumn(
                name: "AutoConfirmOnline",
                table: "outlets",
                newName: "auto_confirm_online");

            migrationBuilder.AlterColumn<string>(
                name: "slug",
                table: "outlets",
                type: "character varying(100)",
                maxLength: 100,
                nullable: true,
                oldClrType: typeof(string),
                oldType: "text",
                oldNullable: true);

            migrationBuilder.AlterColumn<string>(
                name: "description",
                table: "outlets",
                type: "character varying(2000)",
                maxLength: 2000,
                nullable: true,
                oldClrType: typeof(string),
                oldType: "text",
                oldNullable: true);

            migrationBuilder.AlterColumn<string>(
                name: "cover_image_url",
                table: "outlets",
                type: "character varying(500)",
                maxLength: 500,
                nullable: true,
                oldClrType: typeof(string),
                oldType: "text",
                oldNullable: true);

            migrationBuilder.AlterColumn<bool>(
                name: "auto_confirm_online",
                table: "outlets",
                type: "boolean",
                nullable: false,
                defaultValue: true,
                oldClrType: typeof(bool),
                oldType: "boolean");

            migrationBuilder.AddColumn<int>(
                name: "advance_booking_days",
                table: "outlets",
                type: "integer",
                nullable: false,
                defaultValue: 60);

            migrationBuilder.AddColumn<string>(
                name: "cuisine_type",
                table: "outlets",
                type: "character varying(100)",
                maxLength: 100,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "dress_code",
                table: "outlets",
                type: "character varying(100)",
                maxLength: 100,
                nullable: true);

            migrationBuilder.AddColumn<List<string>>(
                name: "gallery_images",
                table: "outlets",
                type: "jsonb",
                nullable: false,
                defaultValueSql: "'[]'::jsonb");

            migrationBuilder.AddColumn<string>(
                name: "website",
                table: "outlets",
                type: "character varying(500)",
                maxLength: 500,
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "advance_booking_days",
                table: "outlets");

            migrationBuilder.DropColumn(
                name: "cuisine_type",
                table: "outlets");

            migrationBuilder.DropColumn(
                name: "dress_code",
                table: "outlets");

            migrationBuilder.DropColumn(
                name: "gallery_images",
                table: "outlets");

            migrationBuilder.DropColumn(
                name: "website",
                table: "outlets");

            migrationBuilder.RenameColumn(
                name: "slug",
                table: "outlets",
                newName: "Slug");

            migrationBuilder.RenameColumn(
                name: "description",
                table: "outlets",
                newName: "Description");

            migrationBuilder.RenameColumn(
                name: "cover_image_url",
                table: "outlets",
                newName: "CoverImageUrl");

            migrationBuilder.RenameColumn(
                name: "auto_confirm_online",
                table: "outlets",
                newName: "AutoConfirmOnline");

            migrationBuilder.AlterColumn<string>(
                name: "Slug",
                table: "outlets",
                type: "text",
                nullable: true,
                oldClrType: typeof(string),
                oldType: "character varying(100)",
                oldMaxLength: 100,
                oldNullable: true);

            migrationBuilder.AlterColumn<string>(
                name: "Description",
                table: "outlets",
                type: "text",
                nullable: true,
                oldClrType: typeof(string),
                oldType: "character varying(2000)",
                oldMaxLength: 2000,
                oldNullable: true);

            migrationBuilder.AlterColumn<string>(
                name: "CoverImageUrl",
                table: "outlets",
                type: "text",
                nullable: true,
                oldClrType: typeof(string),
                oldType: "character varying(500)",
                oldMaxLength: 500,
                oldNullable: true);

            migrationBuilder.AlterColumn<bool>(
                name: "AutoConfirmOnline",
                table: "outlets",
                type: "boolean",
                nullable: false,
                oldClrType: typeof(bool),
                oldType: "boolean",
                oldDefaultValue: true);
        }
    }
}
