using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Reserva.Domain.Entities;

namespace Reserva.Infrastructure.Persistence.Configurations;

public class TableBlockConfiguration : IEntityTypeConfiguration<TableBlock>
{
    public void Configure(EntityTypeBuilder<TableBlock> builder)
    {
        builder.ToTable("table_blocks");
        builder.HasKey(b => b.Id);
        builder.Property(b => b.Id).HasColumnName("block_id").HasDefaultValueSql("gen_random_uuid()");
        builder.Property(b => b.TableId).HasColumnName("table_id");
        builder.Property(b => b.StartAt).HasColumnName("start_at");
        builder.Property(b => b.EndAt).HasColumnName("end_at");
        builder.Property(b => b.Reason).HasColumnName("reason").HasMaxLength(200);
        builder.Property(b => b.CreatedBy).HasColumnName("created_by");
        builder.Property(b => b.CreatedAt).HasColumnName("created_at");
        builder.Property(b => b.UpdatedAt).HasColumnName("updated_at");

        builder.HasOne(b => b.Table).WithMany(t => t.Blocks).HasForeignKey(b => b.TableId).OnDelete(DeleteBehavior.Cascade);
    }
}
