using Reserva.Domain.Common;

namespace Reserva.Domain.Entities;

/// <summary>
/// Represents a service shift within an outlet (e.g., Lunch, Dinner, Brunch).
/// Each shift has its own time window, pacing rules, and booking rules.
/// </summary>
public class Shift : BaseEntity
{
    public Guid OutletId { get; set; }
    public Outlet Outlet { get; set; } = null!;

    public string Name { get; set; } = string.Empty; // e.g., "Lunch", "Dinner", "Brunch"
    public DayOfWeek DayOfWeek { get; set; }

    public TimeOnly StartTime { get; set; }
    public TimeOnly EndTime { get; set; }

    /// <summary>Max covers allowed during this shift</summary>
    public int? MaxCovers { get; set; }

    /// <summary>Max bookings per time slot during this shift</summary>
    public int? MaxBookingsPerSlot { get; set; }

    /// <summary>Whether online booking is allowed for this shift</summary>
    public bool AllowOnlineBooking { get; set; } = true;

    /// <summary>Percentage of tables reserved for walk-ins</summary>
    public int WalkInPercentage { get; set; } = 0;

    /// <summary>Whether this shift is active</summary>
    public bool IsActive { get; set; } = true;

    /// <summary>Sort order for display</summary>
    public int SortOrder { get; set; }
}
