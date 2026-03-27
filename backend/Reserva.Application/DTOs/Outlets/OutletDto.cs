namespace Reserva.Application.DTOs.Outlets;

public class OutletDto
{
    public Guid Id { get; set; }
    public Guid BrandId { get; set; }
    public string Name { get; set; } = string.Empty;
    public string? Address { get; set; }
    public string? Phone { get; set; }
    public string Timezone { get; set; } = "Africa/Cairo";
    public string OpenTime { get; set; } = "10:00";
    public string CloseTime { get; set; } = "23:00";
    public int SlotDurationMin { get; set; }
    public int BufferMin { get; set; }
    public int MaxCoversPerSlot { get; set; }
    public int LargePartyThreshold { get; set; }
    public decimal LargePartyWeight { get; set; }
    public bool IsActive { get; set; }
    public string? Slug { get; set; }
    public string? Description { get; set; }
    public string? CoverImageUrl { get; set; }
    public bool AutoConfirmOnline { get; set; }
    public List<string> GalleryImages { get; set; } = new();
    public string? CuisineType { get; set; }
    public string? DressCode { get; set; }
    public string? Website { get; set; }
    public int AdvanceBookingDays { get; set; }
}

public class CreateOutletRequest
{
    public Guid BrandId { get; set; }
    public string Name { get; set; } = string.Empty;
    public string? Address { get; set; }
    public string? Phone { get; set; }
    public string Timezone { get; set; } = "Africa/Cairo";
    public string OpenTime { get; set; } = "10:00";
    public string CloseTime { get; set; } = "23:00";
    public int SlotDurationMin { get; set; } = 15;
    public int BufferMin { get; set; } = 15;
    public int MaxCoversPerSlot { get; set; } = 24;
    public int LargePartyThreshold { get; set; } = 7;
    public decimal LargePartyWeight { get; set; } = 2.0m;
    public string? Slug { get; set; }
    public string? Description { get; set; }
    public string? CoverImageUrl { get; set; }
    public bool AutoConfirmOnline { get; set; } = true;
    public List<string>? GalleryImages { get; set; }
    public string? CuisineType { get; set; }
    public string? DressCode { get; set; }
    public string? Website { get; set; }
    public int AdvanceBookingDays { get; set; } = 60;
}

public class UpdateOutletRequest
{
    public string Name { get; set; } = string.Empty;
    public string? Address { get; set; }
    public string? Phone { get; set; }
    public string OpenTime { get; set; } = "10:00";
    public string CloseTime { get; set; } = "23:00";
    public int SlotDurationMin { get; set; }
    public int BufferMin { get; set; }
    public int MaxCoversPerSlot { get; set; }
    public int LargePartyThreshold { get; set; }
    public decimal LargePartyWeight { get; set; }
    public bool IsActive { get; set; }
    public string? Slug { get; set; }
    public string? Description { get; set; }
    public string? CoverImageUrl { get; set; }
    public bool AutoConfirmOnline { get; set; }
    public List<string>? GalleryImages { get; set; }
    public string? CuisineType { get; set; }
    public string? DressCode { get; set; }
    public string? Website { get; set; }
    public int AdvanceBookingDays { get; set; } = 60;
}
