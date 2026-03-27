using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Reserva.Domain.Entities;
using Reserva.Domain.Enums;

namespace Reserva.Infrastructure.Persistence.Configurations;

public class WaitlistEntryConfiguration : IEntityTypeConfiguration<WaitlistEntry>
{
    public void Configure(EntityTypeBuilder<WaitlistEntry> builder)
    {
        builder.ToTable("waitlist");
        builder.HasKey(w => w.Id);
        builder.Property(w => w.Id).HasColumnName("waitlist_id").HasDefaultValueSql("gen_random_uuid()");
        builder.Property(w => w.OutletId).HasColumnName("outlet_id");
        builder.Property(w => w.GuestId).HasColumnName("guest_id");
        builder.Property(w => w.PartySize).HasColumnName("party_size");
        builder.Property(w => w.ArrivalTime).HasColumnName("arrival_time");
        builder.Property(w => w.Status).HasColumnName("status").HasConversion<string>().HasMaxLength(20).HasDefaultValue(WaitlistStatus.Waiting);
        builder.Property(w => w.EstimatedWaitMin).HasColumnName("estimated_wait_min");
        builder.Property(w => w.NotifiedAt).HasColumnName("notified_at");
        builder.Property(w => w.ResponseDeadline).HasColumnName("response_deadline");
        builder.Property(w => w.AssignedReservationId).HasColumnName("assigned_reservation_id");
        builder.Property(w => w.Notes).HasColumnName("notes").HasMaxLength(500);
        builder.Property(w => w.GuestName).HasColumnName("guest_name").HasMaxLength(200);
        builder.Property(w => w.GuestPhone).HasColumnName("guest_phone").HasMaxLength(20);
        builder.Property(w => w.CreatedAt).HasColumnName("created_at");
        builder.Property(w => w.UpdatedAt).HasColumnName("updated_at");

        builder.HasOne(w => w.Outlet).WithMany(o => o.WaitlistEntries).HasForeignKey(w => w.OutletId).OnDelete(DeleteBehavior.Cascade);
        builder.HasOne(w => w.Guest).WithMany(g => g.WaitlistEntries).HasForeignKey(w => w.GuestId).OnDelete(DeleteBehavior.SetNull);
        builder.HasOne(w => w.AssignedReservation).WithMany().HasForeignKey(w => w.AssignedReservationId).OnDelete(DeleteBehavior.SetNull);
    }
}
