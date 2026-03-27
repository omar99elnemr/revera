using Reserva.Domain.Common;

namespace Reserva.Domain.Entities;

public class TableBlock : BaseEntity
{
    public Guid TableId { get; set; }
    public DateTimeOffset StartAt { get; set; }
    public DateTimeOffset EndAt { get; set; }
    public string? Reason { get; set; }
    public Guid CreatedBy { get; set; }

    public Table Table { get; set; } = null!;
}
