using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Reserva.Domain.Entities;

namespace Reserva.Infrastructure.Persistence.Configurations;

public class TableCombinationConfiguration : IEntityTypeConfiguration<TableCombination>
{
    public void Configure(EntityTypeBuilder<TableCombination> builder)
    {
        builder.ToTable("table_combinations");
        builder.HasKey(c => c.Id);
        builder.Property(c => c.Id).HasColumnName("combo_id").HasDefaultValueSql("gen_random_uuid()");
        builder.Property(c => c.OutletId).HasColumnName("outlet_id");
        builder.Property(c => c.Label).HasColumnName("label").HasMaxLength(100).IsRequired();
        builder.Property(c => c.TotalCapacity).HasColumnName("total_capacity");
        builder.Property(c => c.IsActive).HasColumnName("is_active").HasDefaultValue(true);
        builder.Property(c => c.CreatedAt).HasColumnName("created_at");
        builder.Property(c => c.UpdatedAt).HasColumnName("updated_at");

        builder.HasOne(c => c.Outlet).WithMany(o => o.TableCombinations).HasForeignKey(c => c.OutletId).OnDelete(DeleteBehavior.Cascade);
    }
}
