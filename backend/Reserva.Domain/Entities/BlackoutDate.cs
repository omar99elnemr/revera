using Reserva.Domain.Common;
using Reserva.Domain.Enums;

namespace Reserva.Domain.Entities;

public class BlackoutDate : BaseEntity
{
    public Guid OutletId { get; set; }
    public DateOnly Date { get; set; }
    public string? Reason { get; set; }
    public BlockType BlockType { get; set; } = BlockType.Full;

    public Outlet Outlet { get; set; } = null!;
}
