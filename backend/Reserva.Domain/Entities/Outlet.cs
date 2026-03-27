using Reserva.Domain.Common;

namespace Reserva.Domain.Entities;

public class Outlet : BaseEntity
{
    public Guid BrandId { get; set; }
    public string Name { get; set; } = string.Empty;
    public string? Address { get; set; }
    public string? Phone { get; set; }
    public string Timezone { get; set; } = "Africa/Cairo";
    public TimeOnly OpenTime { get; set; } = new(10, 0);
    public TimeOnly CloseTime { get; set; } = new(23, 0);
    public int SlotDurationMin { get; set; } = 15;
    public int BufferMin { get; set; } = 15;
    public int MaxCoversPerSlot { get; set; } = 24;
    public int LargePartyThreshold { get; set; } = 7;
    public decimal LargePartyWeight { get; set; } = 2.0m;
    public bool IsActive { get; set; } = true;
    public string? Slug { get; set; }
    public string? Description { get; set; }
    public string? CoverImageUrl { get; set; }
    public bool AutoConfirmOnline { get; set; } = true;
    public List<string> GalleryImages { get; set; } = new();
    public string? CuisineType { get; set; }
    public string? DressCode { get; set; }
    public string? Website { get; set; }
    public int AdvanceBookingDays { get; set; } = 60;

    public Brand Brand { get; set; } = null!;
    public ICollection<Floor> Floors { get; set; } = new List<Floor>();
    public ICollection<Reservation> Reservations { get; set; } = new List<Reservation>();
    public ICollection<WaitlistEntry> WaitlistEntries { get; set; } = new List<WaitlistEntry>();
    public ICollection<TableCombination> TableCombinations { get; set; } = new List<TableCombination>();
    public ICollection<PacingRule> PacingRules { get; set; } = new List<PacingRule>();
    public ICollection<TurnoverMatrix> TurnoverMatrices { get; set; } = new List<TurnoverMatrix>();
    public ICollection<OutletHours> OutletHours { get; set; } = new List<OutletHours>();
    public ICollection<BlackoutDate> BlackoutDates { get; set; } = new List<BlackoutDate>();
}
