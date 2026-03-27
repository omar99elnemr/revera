using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Reserva.Domain.Entities;

namespace Reserva.Infrastructure.Persistence.Configurations;

public class GuestTagConfiguration : IEntityTypeConfiguration<GuestTag>
{
    public void Configure(EntityTypeBuilder<GuestTag> builder)
    {
        builder.ToTable("guest_tags");
        builder.HasKey(t => t.Id);
        builder.Property(t => t.Id).HasColumnName("tag_id").HasDefaultValueSql("gen_random_uuid()");
        builder.Property(t => t.GuestId).HasColumnName("guest_id");
        builder.Property(t => t.Tag).HasColumnName("tag").HasMaxLength(50).IsRequired();
        builder.Property(t => t.TagDefinitionId).HasColumnName("tag_definition_id");
        builder.Property(t => t.CreatedBy).HasColumnName("created_by");
        builder.Property(t => t.CreatedAt).HasColumnName("created_at");
        builder.Property(t => t.UpdatedAt).HasColumnName("updated_at");

        builder.HasOne(t => t.Guest).WithMany(g => g.Tags).HasForeignKey(t => t.GuestId).OnDelete(DeleteBehavior.Cascade);
        builder.HasOne(t => t.TagDefinition).WithMany().HasForeignKey(t => t.TagDefinitionId).OnDelete(DeleteBehavior.SetNull);
        builder.HasIndex(t => new { t.GuestId, t.Tag }).IsUnique();
    }
}
