using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Reserva.Domain.Entities;

namespace Reserva.Infrastructure.Persistence.Configurations;

public class TableCombinationMemberConfiguration : IEntityTypeConfiguration<TableCombinationMember>
{
    public void Configure(EntityTypeBuilder<TableCombinationMember> builder)
    {
        builder.ToTable("table_combination_members");
        builder.HasKey(m => m.Id);
        builder.Property(m => m.Id).HasColumnName("id").HasDefaultValueSql("gen_random_uuid()");
        builder.Property(m => m.ComboId).HasColumnName("combo_id");
        builder.Property(m => m.TableId).HasColumnName("table_id");

        builder.HasOne(m => m.Combination).WithMany(c => c.Members).HasForeignKey(m => m.ComboId).OnDelete(DeleteBehavior.Cascade);
        builder.HasOne(m => m.Table).WithMany(t => t.CombinationMembers).HasForeignKey(m => m.TableId).OnDelete(DeleteBehavior.Cascade);
        builder.HasIndex(m => new { m.ComboId, m.TableId }).IsUnique();
    }
}
