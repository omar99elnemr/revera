using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Reserva.Domain.Entities;

namespace Reserva.Infrastructure.Persistence.Configurations;

public class TurnoverMatrixConfiguration : IEntityTypeConfiguration<TurnoverMatrix>
{
    public void Configure(EntityTypeBuilder<TurnoverMatrix> builder)
    {
        builder.ToTable("turnover_matrix");
        builder.HasKey(t => t.Id);
        builder.Property(t => t.Id).HasColumnName("matrix_id").HasDefaultValueSql("gen_random_uuid()");
        builder.Property(t => t.OutletId).HasColumnName("outlet_id");
        builder.Property(t => t.MinPartySize).HasColumnName("min_party_size");
        builder.Property(t => t.MaxPartySize).HasColumnName("max_party_size");
        builder.Property(t => t.DurationMin).HasColumnName("duration_min");
        builder.Property(t => t.CreatedAt).HasColumnName("created_at");
        builder.Property(t => t.UpdatedAt).HasColumnName("updated_at");

        builder.HasOne(t => t.Outlet).WithMany(o => o.TurnoverMatrices).HasForeignKey(t => t.OutletId).OnDelete(DeleteBehavior.Cascade);
    }
}
