using Reserva.Domain.Common;

namespace Reserva.Domain.Entities;

public class GuestNote : BaseEntity
{
    public Guid GuestId { get; set; }
    public string Note { get; set; } = string.Empty;
    public bool IsInternal { get; set; } = true;
    public Guid CreatedBy { get; set; }

    public Guest Guest { get; set; } = null!;
}
