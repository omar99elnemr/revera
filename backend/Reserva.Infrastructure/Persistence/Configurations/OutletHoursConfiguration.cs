using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Reserva.Domain.Entities;

namespace Reserva.Infrastructure.Persistence.Configurations;

public class OutletHoursConfiguration : IEntityTypeConfiguration<OutletHours>
{
    public void Configure(EntityTypeBuilder<OutletHours> builder)
    {
        builder.ToTable("outlet_hours");
        builder.HasKey(h => h.Id);
        builder.Property(h => h.Id).HasColumnName("hours_id").HasDefaultValueSql("gen_random_uuid()");
        builder.Property(h => h.OutletId).HasColumnName("outlet_id");
        builder.Property(h => h.DayOfWeek).HasColumnName("day_of_week");
        builder.Property(h => h.OpenTime).HasColumnName("open_time");
        builder.Property(h => h.CloseTime).HasColumnName("close_time");
        builder.Property(h => h.IsClosed).HasColumnName("is_closed").HasDefaultValue(false);
        builder.Property(h => h.CreatedAt).HasColumnName("created_at");
        builder.Property(h => h.UpdatedAt).HasColumnName("updated_at");

        builder.HasOne(h => h.Outlet).WithMany(o => o.OutletHours).HasForeignKey(h => h.OutletId).OnDelete(DeleteBehavior.Cascade);
        builder.HasIndex(h => new { h.OutletId, h.DayOfWeek }).IsUnique();
    }
}
