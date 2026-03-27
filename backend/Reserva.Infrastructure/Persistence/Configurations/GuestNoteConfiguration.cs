using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Reserva.Domain.Entities;

namespace Reserva.Infrastructure.Persistence.Configurations;

public class GuestNoteConfiguration : IEntityTypeConfiguration<GuestNote>
{
    public void Configure(EntityTypeBuilder<GuestNote> builder)
    {
        builder.ToTable("guest_notes");
        builder.HasKey(n => n.Id);
        builder.Property(n => n.Id).HasColumnName("note_id").HasDefaultValueSql("gen_random_uuid()");
        builder.Property(n => n.GuestId).HasColumnName("guest_id");
        builder.Property(n => n.Note).HasColumnName("note").IsRequired();
        builder.Property(n => n.IsInternal).HasColumnName("is_internal").HasDefaultValue(true);
        builder.Property(n => n.CreatedBy).HasColumnName("created_by");
        builder.Property(n => n.CreatedAt).HasColumnName("created_at");
        builder.Property(n => n.UpdatedAt).HasColumnName("updated_at");

        builder.HasOne(n => n.Guest).WithMany(g => g.Notes).HasForeignKey(n => n.GuestId).OnDelete(DeleteBehavior.Cascade);
    }
}
