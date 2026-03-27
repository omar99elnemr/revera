using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Reserva.Domain.Entities;

namespace Reserva.Infrastructure.Persistence.Configurations;

public class UserRoleConfiguration : IEntityTypeConfiguration<UserRole>
{
    public void Configure(EntityTypeBuilder<UserRole> builder)
    {
        builder.ToTable("user_roles");
        builder.HasKey(ur => ur.Id);
        builder.Property(ur => ur.Id).HasColumnName("id").HasDefaultValueSql("gen_random_uuid()");
        builder.Property(ur => ur.UserId).HasColumnName("user_id");
        builder.Property(ur => ur.RoleId).HasColumnName("role_id");
        builder.Property(ur => ur.BrandId).HasColumnName("brand_id");
        builder.Property(ur => ur.OutletId).HasColumnName("outlet_id");

        builder.HasOne(ur => ur.User).WithMany(u => u.UserRoles).HasForeignKey(ur => ur.UserId).OnDelete(DeleteBehavior.Cascade);
        builder.HasOne(ur => ur.Role).WithMany(r => r.UserRoles).HasForeignKey(ur => ur.RoleId).OnDelete(DeleteBehavior.Cascade);
        builder.HasOne(ur => ur.Brand).WithMany().HasForeignKey(ur => ur.BrandId).OnDelete(DeleteBehavior.SetNull);
        builder.HasOne(ur => ur.Outlet).WithMany().HasForeignKey(ur => ur.OutletId).OnDelete(DeleteBehavior.SetNull);
    }
}
