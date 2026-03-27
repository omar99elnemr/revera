using Reserva.Domain.Common;

namespace Reserva.Domain.Entities;

public class PacingRule : BaseEntity
{
    public Guid OutletId { get; set; }
    public int DayOfWeek { get; set; }
    public TimeOnly SlotStartTime { get; set; }
    public TimeOnly SlotEndTime { get; set; }
    public int MaxCovers { get; set; }
    public int? MaxBookings { get; set; }
    public bool IsPeakOverride { get; set; }

    public Outlet Outlet { get; set; } = null!;
}
