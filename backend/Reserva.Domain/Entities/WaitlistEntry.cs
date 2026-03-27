using Reserva.Domain.Common;
using Reserva.Domain.Enums;

namespace Reserva.Domain.Entities;

public class WaitlistEntry : BaseEntity
{
    public Guid OutletId { get; set; }
    public Guid? GuestId { get; set; }
    public int PartySize { get; set; }
    public DateTimeOffset ArrivalTime { get; set; }
    public WaitlistStatus Status { get; set; } = WaitlistStatus.Waiting;
    public int? EstimatedWaitMin { get; set; }
    public DateTimeOffset? NotifiedAt { get; set; }
    public DateTimeOffset? ResponseDeadline { get; set; }
    public Guid? AssignedReservationId { get; set; }
    public string? Notes { get; set; }
    public string? GuestName { get; set; }
    public string? GuestPhone { get; set; }

    public Outlet Outlet { get; set; } = null!;
    public Guest? Guest { get; set; }
    public Reservation? AssignedReservation { get; set; }
}
