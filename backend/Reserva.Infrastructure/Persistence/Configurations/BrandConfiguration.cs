using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Reserva.Domain.Entities;

namespace Reserva.Infrastructure.Persistence.Configurations;

public class BrandConfiguration : IEntityTypeConfiguration<Brand>
{
    public void Configure(EntityTypeBuilder<Brand> builder)
    {
        builder.ToTable("brands");
        builder.HasKey(b => b.Id);
        builder.Property(b => b.Id).HasColumnName("brand_id").HasDefaultValueSql("gen_random_uuid()");
        builder.Property(b => b.CompanyId).HasColumnName("company_id");
        builder.Property(b => b.Name).HasColumnName("name").HasMaxLength(200).IsRequired();
        builder.Property(b => b.PrimaryColor).HasColumnName("primary_color").HasMaxLength(20).HasDefaultValue("#1E40AF");
        builder.Property(b => b.SecondaryColor).HasColumnName("secondary_color").HasMaxLength(20);
        builder.Property(b => b.LogoUrl).HasColumnName("logo_url").HasMaxLength(500);
        builder.Property(b => b.FontFamily).HasColumnName("font_family").HasMaxLength(100);
        builder.Property(b => b.CreatedAt).HasColumnName("created_at");
        builder.Property(b => b.UpdatedAt).HasColumnName("updated_at");

        builder.HasMany(b => b.Outlets).WithOne(o => o.Brand).HasForeignKey(o => o.BrandId).OnDelete(DeleteBehavior.Cascade);
    }
}
