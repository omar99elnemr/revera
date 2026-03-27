using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Reserva.Domain.Entities;

namespace Reserva.Infrastructure.Persistence.Configurations;

public class PacingRuleConfiguration : IEntityTypeConfiguration<PacingRule>
{
    public void Configure(EntityTypeBuilder<PacingRule> builder)
    {
        builder.ToTable("pacing_rules");
        builder.HasKey(p => p.Id);
        builder.Property(p => p.Id).HasColumnName("rule_id").HasDefaultValueSql("gen_random_uuid()");
        builder.Property(p => p.OutletId).HasColumnName("outlet_id");
        builder.Property(p => p.DayOfWeek).HasColumnName("day_of_week");
        builder.Property(p => p.SlotStartTime).HasColumnName("slot_start_time");
        builder.Property(p => p.SlotEndTime).HasColumnName("slot_end_time");
        builder.Property(p => p.MaxCovers).HasColumnName("max_covers");
        builder.Property(p => p.MaxBookings).HasColumnName("max_bookings");
        builder.Property(p => p.IsPeakOverride).HasColumnName("is_peak_override").HasDefaultValue(false);
        builder.Property(p => p.CreatedAt).HasColumnName("created_at");
        builder.Property(p => p.UpdatedAt).HasColumnName("updated_at");

        builder.HasOne(p => p.Outlet).WithMany(o => o.PacingRules).HasForeignKey(p => p.OutletId).OnDelete(DeleteBehavior.Cascade);
    }
}
