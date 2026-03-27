using Reserva.Domain.Common;

namespace Reserva.Domain.Entities;

public class GuestReview : BaseEntity
{
    public Guid GuestId { get; set; }
    public Guest Guest { get; set; } = null!;
    public Guid? ReservationId { get; set; }
    public Reservation? Reservation { get; set; }
    public int Rating { get; set; } // 1-5
    public string? Comment { get; set; }
    public Guid CreatedBy { get; set; }
}
