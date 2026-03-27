using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Reserva.Domain.Entities;
using Reserva.Domain.Enums;

namespace Reserva.Infrastructure.Persistence.Configurations;

public class GuestConfiguration : IEntityTypeConfiguration<Guest>
{
    public void Configure(EntityTypeBuilder<Guest> builder)
    {
        builder.ToTable("guests");
        builder.HasKey(g => g.Id);
        builder.Property(g => g.Id).HasColumnName("guest_id").HasDefaultValueSql("gen_random_uuid()");
        builder.Property(g => g.Name).HasColumnName("name").HasMaxLength(200).IsRequired();
        builder.Property(g => g.Phone).HasColumnName("phone").HasMaxLength(20);
        builder.Property(g => g.Email).HasColumnName("email").HasMaxLength(200);
        builder.Property(g => g.VipStatus).HasColumnName("vip_status").HasConversion<string>().HasMaxLength(20).HasDefaultValue(VipStatus.None);
        builder.Property(g => g.SeatingPreference).HasColumnName("seating_preference").HasConversion<string>().HasMaxLength(20).HasDefaultValue(SeatingPreference.Any);
        builder.Property(g => g.PreferredLanguage).HasColumnName("preferred_language").HasMaxLength(10).HasDefaultValue("en");
        builder.Property(g => g.VisitCount).HasColumnName("visit_count").HasDefaultValue(0);
        builder.Property(g => g.NoShowCount).HasColumnName("no_show_count").HasDefaultValue(0);
        builder.Property(g => g.LastVisitAt).HasColumnName("last_visit_at");
        builder.Property(g => g.LifetimeSpend).HasColumnName("lifetime_spend").HasPrecision(12, 2);
        builder.Property(g => g.Birthday).HasColumnName("birthday");
        builder.Property(g => g.IsBlocked).HasColumnName("is_blocked").HasDefaultValue(false);
        builder.Property(g => g.BlockReason).HasColumnName("block_reason").HasMaxLength(500);
        builder.Property(g => g.PhotoUrl).HasColumnName("photo_url").HasMaxLength(500);
        builder.Property(g => g.CreatedAt).HasColumnName("created_at");
        builder.Property(g => g.UpdatedAt).HasColumnName("updated_at");
        builder.HasIndex(g => g.Phone);
        builder.HasIndex(g => g.Email);
    }
}
