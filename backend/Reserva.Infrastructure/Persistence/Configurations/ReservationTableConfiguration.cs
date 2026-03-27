using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Reserva.Domain.Entities;

namespace Reserva.Infrastructure.Persistence.Configurations;

public class ReservationTableConfiguration : IEntityTypeConfiguration<ReservationTable>
{
    public void Configure(EntityTypeBuilder<ReservationTable> builder)
    {
        builder.ToTable("reservation_tables");
        builder.HasKey(rt => rt.Id);
        builder.Property(rt => rt.Id).HasColumnName("id").HasDefaultValueSql("gen_random_uuid()");
        builder.Property(rt => rt.ReservationId).HasColumnName("reservation_id");
        builder.Property(rt => rt.TableId).HasColumnName("table_id");
        builder.Property(rt => rt.IsPrimary).HasColumnName("is_primary").HasDefaultValue(true);

        builder.HasOne(rt => rt.Reservation).WithMany(r => r.ReservationTables).HasForeignKey(rt => rt.ReservationId).OnDelete(DeleteBehavior.Cascade);
        builder.HasOne(rt => rt.Table).WithMany(t => t.ReservationTables).HasForeignKey(rt => rt.TableId).OnDelete(DeleteBehavior.Cascade);

        builder.HasIndex(rt => new { rt.ReservationId, rt.TableId }).IsUnique();
    }
}
