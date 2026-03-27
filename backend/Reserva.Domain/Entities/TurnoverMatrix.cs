using Reserva.Domain.Common;

namespace Reserva.Domain.Entities;

public class TurnoverMatrix : BaseEntity
{
    public Guid OutletId { get; set; }
    public int MinPartySize { get; set; }
    public int MaxPartySize { get; set; }
    public int DurationMin { get; set; }

    public Outlet Outlet { get; set; } = null!;
}
