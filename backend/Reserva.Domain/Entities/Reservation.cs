using Reserva.Domain.Common;
using Reserva.Domain.Enums;

namespace Reserva.Domain.Entities;

public class Reservation : BaseEntity
{
    public Guid? GuestId { get; set; }
    public Guid OutletId { get; set; }
    public int PartySize { get; set; }
    public DateTimeOffset ReservationStart { get; set; }
    public DateTimeOffset ReservationEnd { get; set; }
    public ReservationStatus Status { get; set; } = ReservationStatus.Confirmed;
    public ReservationSource Source { get; set; } = ReservationSource.Hostess;
    public ReservationType Type { get; set; } = ReservationType.DineIn;
    public string? SpecialRequests { get; set; }
    public string? InternalNotes { get; set; }
    public DateTimeOffset? CheckedInAt { get; set; }
    public DateTimeOffset? SeatedAt { get; set; }
    public DateTimeOffset? CancelledAt { get; set; }
    public string? CancellationReason { get; set; }
    public decimal? DepositAmount { get; set; }
    public PaymentStatus PaymentStatus { get; set; } = PaymentStatus.None;
    public string ConfirmationCode { get; set; } = string.Empty;
    public decimal? AmountSpent { get; set; }
    public Guid? CreatedByUserId { get; set; }
    
    // Check-in tracking
    public int AttendedMale { get; set; }
    public int AttendedFemale { get; set; }
    public int AttendedChildren { get; set; }

    public Guest? Guest { get; set; }
    public Outlet Outlet { get; set; } = null!;
    public User? CreatedByUser { get; set; }
    public ICollection<ReservationTable> ReservationTables { get; set; } = new List<ReservationTable>();
    public ICollection<ReservationStatusLog> StatusLogs { get; set; } = new List<ReservationStatusLog>();
    public ICollection<ReservationTag> ReservationTags { get; set; } = new List<ReservationTag>();
}
