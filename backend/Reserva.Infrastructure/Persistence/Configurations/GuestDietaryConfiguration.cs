using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Reserva.Domain.Entities;

namespace Reserva.Infrastructure.Persistence.Configurations;

public class GuestDietaryConfiguration : IEntityTypeConfiguration<GuestDietary>
{
    public void Configure(EntityTypeBuilder<GuestDietary> builder)
    {
        builder.ToTable("guest_dietary");
        builder.HasKey(d => d.Id);
        builder.Property(d => d.Id).HasColumnName("dietary_id").HasDefaultValueSql("gen_random_uuid()");
        builder.Property(d => d.GuestId).HasColumnName("guest_id");
        builder.Property(d => d.Restriction).HasColumnName("restriction").HasMaxLength(100).IsRequired();
        builder.Property(d => d.CreatedAt).HasColumnName("created_at");
        builder.Property(d => d.UpdatedAt).HasColumnName("updated_at");

        builder.HasOne(d => d.Guest).WithMany(g => g.DietaryRestrictions).HasForeignKey(d => d.GuestId).OnDelete(DeleteBehavior.Cascade);
        builder.HasIndex(d => new { d.GuestId, d.Restriction }).IsUnique();
    }
}
