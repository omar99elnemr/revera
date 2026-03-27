using Reserva.Domain.Common;

namespace Reserva.Domain.Entities;

public class TableCombinationMember
{
    public Guid Id { get; set; }
    public Guid ComboId { get; set; }
    public Guid TableId { get; set; }

    public TableCombination Combination { get; set; } = null!;
    public Table Table { get; set; } = null!;
}
