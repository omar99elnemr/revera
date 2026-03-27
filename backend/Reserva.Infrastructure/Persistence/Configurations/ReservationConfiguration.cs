using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Reserva.Domain.Entities;
using Reserva.Domain.Enums;

namespace Reserva.Infrastructure.Persistence.Configurations;

public class ReservationConfiguration : IEntityTypeConfiguration<Reservation>
{
    public void Configure(EntityTypeBuilder<Reservation> builder)
    {
        builder.ToTable("reservations");
        builder.HasKey(r => r.Id);
        builder.Property(r => r.Id).HasColumnName("reservation_id").HasDefaultValueSql("gen_random_uuid()");
        builder.Property(r => r.GuestId).HasColumnName("guest_id");
        builder.Property(r => r.OutletId).HasColumnName("outlet_id");
        builder.Property(r => r.PartySize).HasColumnName("party_size");
        builder.Property(r => r.ReservationStart).HasColumnName("reservation_start");
        builder.Property(r => r.ReservationEnd).HasColumnName("reservation_end");
        builder.Property(r => r.Status).HasColumnName("status").HasConversion<string>().HasMaxLength(20);
        builder.Property(r => r.Source).HasColumnName("source").HasConversion<string>().HasMaxLength(20);
        builder.Property(r => r.SpecialRequests).HasColumnName("special_requests");
        builder.Property(r => r.InternalNotes).HasColumnName("internal_notes");
        builder.Property(r => r.DepositAmount).HasColumnName("deposit_amount").HasPrecision(10, 2);
        builder.Property(r => r.PaymentStatus).HasColumnName("payment_status").HasConversion<string>().HasMaxLength(20).HasDefaultValue(PaymentStatus.None);
        builder.Property(r => r.ConfirmationCode).HasColumnName("confirmation_code").HasMaxLength(8);
        builder.Property(r => r.CreatedByUserId).HasColumnName("created_by");
        builder.Property(r => r.CreatedAt).HasColumnName("created_at");
        builder.Property(r => r.UpdatedAt).HasColumnName("updated_at");

        builder.HasOne(r => r.Guest).WithMany(g => g.Reservations).HasForeignKey(r => r.GuestId).OnDelete(DeleteBehavior.SetNull);
        builder.HasOne(r => r.Outlet).WithMany(o => o.Reservations).HasForeignKey(r => r.OutletId).OnDelete(DeleteBehavior.Cascade);
        builder.HasOne(r => r.CreatedByUser).WithMany().HasForeignKey(r => r.CreatedByUserId).OnDelete(DeleteBehavior.SetNull);

        builder.HasIndex(r => r.ConfirmationCode).IsUnique();
        builder.HasIndex(r => new { r.OutletId, r.ReservationStart });
        builder.HasIndex(r => r.Status);
    }
}
