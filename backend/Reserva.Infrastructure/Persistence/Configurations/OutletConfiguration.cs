using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Reserva.Domain.Entities;

namespace Reserva.Infrastructure.Persistence.Configurations;

public class OutletConfiguration : IEntityTypeConfiguration<Outlet>
{
    public void Configure(EntityTypeBuilder<Outlet> builder)
    {
        builder.ToTable("outlets");
        builder.HasKey(o => o.Id);
        builder.Property(o => o.Id).HasColumnName("outlet_id").HasDefaultValueSql("gen_random_uuid()");
        builder.Property(o => o.BrandId).HasColumnName("brand_id");
        builder.Property(o => o.Name).HasColumnName("name").HasMaxLength(200).IsRequired();
        builder.Property(o => o.Address).HasColumnName("address").HasMaxLength(500);
        builder.Property(o => o.Phone).HasColumnName("phone").HasMaxLength(20);
        builder.Property(o => o.Timezone).HasColumnName("timezone").HasMaxLength(50).HasDefaultValue("Africa/Cairo");
        builder.Property(o => o.OpenTime).HasColumnName("open_time");
        builder.Property(o => o.CloseTime).HasColumnName("close_time");
        builder.Property(o => o.SlotDurationMin).HasColumnName("slot_duration_min").HasDefaultValue(15);
        builder.Property(o => o.BufferMin).HasColumnName("buffer_min").HasDefaultValue(15);
        builder.Property(o => o.MaxCoversPerSlot).HasColumnName("max_covers_per_slot").HasDefaultValue(24);
        builder.Property(o => o.LargePartyThreshold).HasColumnName("large_party_threshold").HasDefaultValue(7);
        builder.Property(o => o.LargePartyWeight).HasColumnName("large_party_weight").HasPrecision(5, 2).HasDefaultValue(2.0m);
        builder.Property(o => o.IsActive).HasColumnName("is_active").HasDefaultValue(true);
        builder.Property(o => o.Slug).HasColumnName("slug").HasMaxLength(100);
        builder.Property(o => o.Description).HasColumnName("description").HasMaxLength(2000);
        builder.Property(o => o.CoverImageUrl).HasColumnName("cover_image_url").HasMaxLength(500);
        builder.Property(o => o.AutoConfirmOnline).HasColumnName("auto_confirm_online").HasDefaultValue(true);
        builder.Property(o => o.GalleryImages).HasColumnName("gallery_images").HasColumnType("jsonb").HasDefaultValueSql("'[]'::jsonb");
        builder.Property(o => o.CuisineType).HasColumnName("cuisine_type").HasMaxLength(100);
        builder.Property(o => o.DressCode).HasColumnName("dress_code").HasMaxLength(100);
        builder.Property(o => o.Website).HasColumnName("website").HasMaxLength(500);
        builder.Property(o => o.AdvanceBookingDays).HasColumnName("advance_booking_days").HasDefaultValue(60);
        builder.Property(o => o.CreatedAt).HasColumnName("created_at");
        builder.Property(o => o.UpdatedAt).HasColumnName("updated_at");
    }
}
