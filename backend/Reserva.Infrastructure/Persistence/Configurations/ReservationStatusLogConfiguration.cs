using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Reserva.Domain.Entities;

namespace Reserva.Infrastructure.Persistence.Configurations;

public class ReservationStatusLogConfiguration : IEntityTypeConfiguration<ReservationStatusLog>
{
    public void Configure(EntityTypeBuilder<ReservationStatusLog> builder)
    {
        builder.ToTable("reservation_status_logs");
        builder.HasKey(l => l.Id);
        builder.Property(l => l.Id).HasColumnName("log_id").HasDefaultValueSql("gen_random_uuid()");
        builder.Property(l => l.ReservationId).HasColumnName("reservation_id");
        builder.Property(l => l.FromStatus).HasColumnName("from_status").HasConversion<string>().HasMaxLength(20);
        builder.Property(l => l.ToStatus).HasColumnName("to_status").HasConversion<string>().HasMaxLength(20);
        builder.Property(l => l.ChangedBy).HasColumnName("changed_by");
        builder.Property(l => l.ChangedAt).HasColumnName("changed_at");
        builder.Property(l => l.Reason).HasColumnName("reason").HasMaxLength(500);

        builder.HasOne(l => l.Reservation).WithMany(r => r.StatusLogs).HasForeignKey(l => l.ReservationId).OnDelete(DeleteBehavior.Cascade);
        builder.HasIndex(l => l.ReservationId);
    }
}
