using Reserva.Domain.Common;
using Reserva.Domain.Enums;

namespace Reserva.Domain.Entities;

public class Guest : BaseEntity
{
    public string Name { get; set; } = string.Empty;
    public string? Phone { get; set; }
    public string? PhoneCountryCode { get; set; }
    public string? Email { get; set; }
    public VipStatus VipStatus { get; set; } = VipStatus.None;
    public SeatingPreference SeatingPreference { get; set; } = SeatingPreference.Any;
    public string PreferredLanguage { get; set; } = "en";
    public int VisitCount { get; set; }
    public int NoShowCount { get; set; }
    public DateTimeOffset? LastVisitAt { get; set; }
    public decimal? LifetimeSpend { get; set; }
    public DateOnly? Birthday { get; set; }
    public bool IsBlocked { get; set; }
    public string? BlockReason { get; set; }
    public string? PhotoUrl { get; set; }
    public string? Gender { get; set; }
    public string? Nationality { get; set; }
    public string? Instagram { get; set; }
    public string? FacebookUrl { get; set; }
    public string? CompanyName { get; set; }
    public string? Position { get; set; }
    public string? Address { get; set; }
    public string? MembershipCode { get; set; }
    public int CancellationCount { get; set; }

    public ICollection<GuestTag> Tags { get; set; } = new List<GuestTag>();
    public ICollection<GuestNote> Notes { get; set; } = new List<GuestNote>();
    public ICollection<GuestDietary> DietaryRestrictions { get; set; } = new List<GuestDietary>();
    public ICollection<GuestReview> Reviews { get; set; } = new List<GuestReview>();
    public ICollection<Reservation> Reservations { get; set; } = new List<Reservation>();
    public ICollection<WaitlistEntry> WaitlistEntries { get; set; } = new List<WaitlistEntry>();
}
