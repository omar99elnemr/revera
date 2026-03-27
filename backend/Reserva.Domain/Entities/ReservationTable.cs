namespace Reserva.Domain.Entities;

public class ReservationTable
{
    public Guid Id { get; set; }
    public Guid ReservationId { get; set; }
    public Guid TableId { get; set; }
    public bool IsPrimary { get; set; } = true;

    public Reservation Reservation { get; set; } = null!;
    public Table Table { get; set; } = null!;
}
