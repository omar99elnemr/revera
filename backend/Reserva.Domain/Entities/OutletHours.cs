using Reserva.Domain.Common;

namespace Reserva.Domain.Entities;

public class OutletHours : BaseEntity
{
    public Guid OutletId { get; set; }
    public int DayOfWeek { get; set; }
    public TimeOnly OpenTime { get; set; }
    public TimeOnly CloseTime { get; set; }
    public bool IsClosed { get; set; }

    public Outlet Outlet { get; set; } = null!;
}
