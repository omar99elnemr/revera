using Reserva.Domain.Common;

namespace Reserva.Domain.Entities;

public class TableCombination : BaseEntity
{
    public Guid OutletId { get; set; }
    public string Label { get; set; } = string.Empty;
    public int TotalCapacity { get; set; }
    public bool IsActive { get; set; } = true;

    public Outlet Outlet { get; set; } = null!;
    public ICollection<TableCombinationMember> Members { get; set; } = new List<TableCombinationMember>();
}
