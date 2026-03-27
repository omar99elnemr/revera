using Reserva.Domain.Enums;

namespace Reserva.Domain.Entities;

public class ReservationStatusLog
{
    public Guid Id { get; set; }
    public Guid ReservationId { get; set; }
    public ReservationStatus FromStatus { get; set; }
    public ReservationStatus ToStatus { get; set; }
    public Guid? ChangedBy { get; set; }
    public DateTimeOffset ChangedAt { get; set; } = DateTimeOffset.UtcNow;
    public string? Reason { get; set; }

    public Reservation Reservation { get; set; } = null!;
}
