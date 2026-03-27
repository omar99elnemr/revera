namespace Reserva.Application.DTOs.Guests;

public class GuestDto
{
    public Guid Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string? Phone { get; set; }
    public string? PhoneCountryCode { get; set; }
    public string? Email { get; set; }
    public string VipStatus { get; set; } = "None";
    public string SeatingPreference { get; set; } = "Any";
    public string PreferredLanguage { get; set; } = "en";
    public int VisitCount { get; set; }
    public int NoShowCount { get; set; }
    public int CancellationCount { get; set; }
    public DateTimeOffset? LastVisitAt { get; set; }
    public decimal? LifetimeSpend { get; set; }
    public decimal? AverageSpend { get; set; }
    public string? Birthday { get; set; }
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
    public DateTimeOffset CreatedAt { get; set; }
    public List<string> Tags { get; set; } = new();
    public List<string> DietaryRestrictions { get; set; } = new();
    public int TotalReservations { get; set; }
    public double AverageRating { get; set; }
}

public class CreateGuestRequest
{
    public string Name { get; set; } = string.Empty;
    public string? Phone { get; set; }
    public string? PhoneCountryCode { get; set; }
    public string? Email { get; set; }
    public string VipStatus { get; set; } = "None";
    public string SeatingPreference { get; set; } = "Any";
    public string? Birthday { get; set; }
    public string? Gender { get; set; }
    public string? Nationality { get; set; }
    public string? Instagram { get; set; }
    public string? FacebookUrl { get; set; }
    public string? CompanyName { get; set; }
    public string? Position { get; set; }
    public string? Address { get; set; }
    public string? MembershipCode { get; set; }
    public List<string> Tags { get; set; } = new();
    public List<string> DietaryRestrictions { get; set; } = new();
}

public class UpdateGuestRequest
{
    public string Name { get; set; } = string.Empty;
    public string? Phone { get; set; }
    public string? PhoneCountryCode { get; set; }
    public string? Email { get; set; }
    public string VipStatus { get; set; } = "None";
    public string SeatingPreference { get; set; } = "Any";
    public string? Birthday { get; set; }
    public string? Gender { get; set; }
    public string? Nationality { get; set; }
    public string? Instagram { get; set; }
    public string? FacebookUrl { get; set; }
    public string? CompanyName { get; set; }
    public string? Position { get; set; }
    public string? Address { get; set; }
    public string? MembershipCode { get; set; }
    public bool IsBlocked { get; set; }
    public string? BlockReason { get; set; }
}

public class AddGuestNoteRequest
{
    public string Note { get; set; } = string.Empty;
    public bool IsInternal { get; set; } = true;
}

public class AddGuestReviewRequest
{
    public Guid? ReservationId { get; set; }
    public int Rating { get; set; } // 1-5
    public string? Comment { get; set; }
}

public class BlacklistRequest
{
    public bool IsBlocked { get; set; }
    public string? Reason { get; set; }
}
