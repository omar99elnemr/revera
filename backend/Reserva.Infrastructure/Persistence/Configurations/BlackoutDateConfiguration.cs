using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Reserva.Domain.Entities;
using Reserva.Domain.Enums;

namespace Reserva.Infrastructure.Persistence.Configurations;

public class BlackoutDateConfiguration : IEntityTypeConfiguration<BlackoutDate>
{
    public void Configure(EntityTypeBuilder<BlackoutDate> builder)
    {
        builder.ToTable("blackout_dates");
        builder.HasKey(b => b.Id);
        builder.Property(b => b.Id).HasColumnName("blackout_id").HasDefaultValueSql("gen_random_uuid()");
        builder.Property(b => b.OutletId).HasColumnName("outlet_id");
        builder.Property(b => b.Date).HasColumnName("date");
        builder.Property(b => b.Reason).HasColumnName("reason").HasMaxLength(200);
        builder.Property(b => b.BlockType).HasColumnName("block_type").HasConversion<string>().HasMaxLength(20).HasDefaultValue(BlockType.Full);
        builder.Property(b => b.CreatedAt).HasColumnName("created_at");
        builder.Property(b => b.UpdatedAt).HasColumnName("updated_at");

        builder.HasOne(b => b.Outlet).WithMany(o => o.BlackoutDates).HasForeignKey(b => b.OutletId).OnDelete(DeleteBehavior.Cascade);
        builder.HasIndex(b => new { b.OutletId, b.Date }).IsUnique();
    }
}
