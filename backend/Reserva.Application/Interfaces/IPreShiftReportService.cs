namespace Reserva.Application.Interfaces;

/// <summary>
/// Pre-shift report service generates automated briefing reports before each service shift.
/// Includes VIP arrivals, birthday guests, special requests, and key metrics.
/// </summary>
public interface IPreShiftReportService
{
    /// <summary>Generate a pre-shift report for an outlet and date</summary>
    Task<PreShiftReport> GenerateAsync(Guid outletId, DateOnly date, string shift = "dinner");
}

public class PreShiftReport
{
    public Guid OutletId { get; set; }
    public DateOnly Date { get; set; }
    public string Shift { get; set; } = string.Empty;
    public DateTimeOffset GeneratedAt { get; set; } = DateTimeOffset.UtcNow;

    // Summary metrics
    public int TotalReservations { get; set; }
    public int TotalCovers { get; set; }
    public int WaitlistCount { get; set; }
    public int AvailableTables { get; set; }

    // Alerts
    public List<VipArrival> VipArrivals { get; set; } = new();
    public List<BirthdayGuest> BirthdayGuests { get; set; } = new();
    public List<SpecialRequestAlert> SpecialRequests { get; set; } = new();
    public List<HighRiskBooking> HighRiskBookings { get; set; } = new();

    // Notes
    public List<string> StaffNotes { get; set; } = new();
}

public class VipArrival
{
    public string GuestName { get; set; } = string.Empty;
    public string VipStatus { get; set; } = string.Empty;
    public int VisitCount { get; set; }
    public string ReservationTime { get; set; } = string.Empty;
    public int PartySize { get; set; }
    public string? Notes { get; set; }
}

public class BirthdayGuest
{
    public string GuestName { get; set; } = string.Empty;
    public string ReservationTime { get; set; } = string.Empty;
    public int PartySize { get; set; }
}

public class SpecialRequestAlert
{
    public string GuestName { get; set; } = string.Empty;
    public string ReservationTime { get; set; } = string.Empty;
    public string Request { get; set; } = string.Empty;
    public List<string> DietaryRestrictions { get; set; } = new();
}

public class HighRiskBooking
{
    public string GuestName { get; set; } = string.Empty;
    public string ReservationTime { get; set; } = string.Empty;
    public int NoShowCount { get; set; }
    public string Reason { get; set; } = string.Empty;
}
