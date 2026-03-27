using Reserva.Domain.Common;

namespace Reserva.Domain.Entities;

public class ReservationTag : BaseEntity
{
    public Guid ReservationId { get; set; }
    public Guid TagDefinitionId { get; set; }
    public Guid CreatedBy { get; set; }

    public Reservation Reservation { get; set; } = null!;
    public TagDefinition TagDefinition { get; set; } = null!;
}
