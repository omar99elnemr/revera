using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Reserva.Domain.Entities;
using Reserva.Domain.Enums;

namespace Reserva.Infrastructure.Persistence.Configurations;

public class TableConfiguration : IEntityTypeConfiguration<Table>
{
    public void Configure(EntityTypeBuilder<Table> builder)
    {
        builder.ToTable("tables");
        builder.HasKey(t => t.Id);
        builder.Property(t => t.Id).HasColumnName("table_id").HasDefaultValueSql("gen_random_uuid()");
        builder.Property(t => t.FloorId).HasColumnName("floor_id");
        builder.Property(t => t.OutletId).HasColumnName("outlet_id");
        builder.Property(t => t.TableNumber).HasColumnName("table_number").HasMaxLength(20).IsRequired();
        builder.Property(t => t.Capacity).HasColumnName("capacity");
        builder.Property(t => t.MinCapacity).HasColumnName("min_capacity").HasDefaultValue(1);
        builder.Property(t => t.Shape).HasColumnName("shape").HasConversion<string>().HasMaxLength(20);
        builder.Property(t => t.PosX).HasColumnName("pos_x");
        builder.Property(t => t.PosY).HasColumnName("pos_y");
        builder.Property(t => t.Rotation).HasColumnName("rotation");
        builder.Property(t => t.IsCombinable).HasColumnName("is_combinable");
        builder.Property(t => t.IsActive).HasColumnName("is_active").HasDefaultValue(true);
        builder.Property(t => t.TurnoverOverrideMin).HasColumnName("turnover_override_min");
        builder.Property(t => t.Status).HasColumnName("status").HasConversion<string>().HasMaxLength(20);
        builder.Property(t => t.CreatedAt).HasColumnName("created_at");
        builder.Property(t => t.UpdatedAt).HasColumnName("updated_at");

        builder.HasOne(t => t.Outlet).WithMany().HasForeignKey(t => t.OutletId).OnDelete(DeleteBehavior.Restrict);
        builder.HasIndex(t => new { t.OutletId, t.TableNumber }).IsUnique();
    }
}
