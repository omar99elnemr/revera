using Reserva.Domain.Common;

namespace Reserva.Domain.Entities;

public class GuestDietary : BaseEntity
{
    public Guid GuestId { get; set; }
    public string Restriction { get; set; } = string.Empty;

    public Guest Guest { get; set; } = null!;
}
