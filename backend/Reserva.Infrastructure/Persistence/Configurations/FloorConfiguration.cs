using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Reserva.Domain.Entities;

namespace Reserva.Infrastructure.Persistence.Configurations;

public class FloorConfiguration : IEntityTypeConfiguration<Floor>
{
    public void Configure(EntityTypeBuilder<Floor> builder)
    {
        builder.ToTable("floors");
        builder.HasKey(f => f.Id);
        builder.Property(f => f.Id).HasColumnName("floor_id").HasDefaultValueSql("gen_random_uuid()");
        builder.Property(f => f.OutletId).HasColumnName("outlet_id");
        builder.Property(f => f.Name).HasColumnName("name").HasMaxLength(100).IsRequired();
        builder.Property(f => f.SortOrder).HasColumnName("sort_order");
        builder.Property(f => f.BackgroundImageUrl).HasColumnName("background_image_url").HasMaxLength(500);
        builder.Property(f => f.CanvasWidth).HasColumnName("canvas_width").HasDefaultValue(1200);
        builder.Property(f => f.CanvasHeight).HasColumnName("canvas_height").HasDefaultValue(800);
        builder.Property(f => f.CreatedAt).HasColumnName("created_at");
        builder.Property(f => f.UpdatedAt).HasColumnName("updated_at");

        builder.HasOne(f => f.Outlet).WithMany(o => o.Floors).HasForeignKey(f => f.OutletId).OnDelete(DeleteBehavior.Cascade);
        builder.HasMany(f => f.Tables).WithOne(t => t.Floor).HasForeignKey(t => t.FloorId).OnDelete(DeleteBehavior.Cascade);
    }
}
