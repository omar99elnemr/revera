using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Reserva.Domain.Entities;

namespace Reserva.Infrastructure.Persistence.Configurations;

public class ReservationTagConfiguration : IEntityTypeConfiguration<ReservationTag>
{
    public void Configure(EntityTypeBuilder<ReservationTag> builder)
    {
        builder.ToTable("reservation_tags");
        builder.HasKey(t => t.Id);
        builder.Property(t => t.Id).HasColumnName("tag_id").HasDefaultValueSql("gen_random_uuid()");
        builder.Property(t => t.ReservationId).HasColumnName("reservation_id");
        builder.Property(t => t.TagDefinitionId).HasColumnName("tag_definition_id");
        builder.Property(t => t.CreatedBy).HasColumnName("created_by");
        builder.Property(t => t.CreatedAt).HasColumnName("created_at");
        builder.Property(t => t.UpdatedAt).HasColumnName("updated_at");

        builder.HasOne(t => t.Reservation).WithMany(r => r.ReservationTags).HasForeignKey(t => t.ReservationId).OnDelete(DeleteBehavior.Cascade);
        builder.HasOne(t => t.TagDefinition).WithMany().HasForeignKey(t => t.TagDefinitionId).OnDelete(DeleteBehavior.Cascade);
        builder.HasIndex(t => new { t.ReservationId, t.TagDefinitionId }).IsUnique();
    }
}
