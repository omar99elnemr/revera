using Reserva.Domain.Common;
using Reserva.Domain.Enums;

namespace Reserva.Domain.Entities;

public class Table : BaseEntity
{
    public Guid FloorId { get; set; }
    public Guid OutletId { get; set; }
    public string TableNumber { get; set; } = string.Empty;
    public int Capacity { get; set; }
    public int MinCapacity { get; set; } = 1;
    public TableShape Shape { get; set; } = TableShape.Rectangle;
    public double PosX { get; set; }
    public double PosY { get; set; }
    public double Rotation { get; set; }
    public bool IsCombinable { get; set; }
    public bool IsActive { get; set; } = true;
    public int? TurnoverOverrideMin { get; set; }
    public TableStatus Status { get; set; } = TableStatus.Available;

    public Floor Floor { get; set; } = null!;
    public Outlet Outlet { get; set; } = null!;
    public ICollection<ReservationTable> ReservationTables { get; set; } = new List<ReservationTable>();
    public ICollection<TableCombinationMember> CombinationMembers { get; set; } = new List<TableCombinationMember>();
    public ICollection<TableBlock> Blocks { get; set; } = new List<TableBlock>();
}
