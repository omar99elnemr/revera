namespace Reserva.Application.DTOs.Reservations;

public class ReservationDto
{
    public Guid Id { get; set; }
    public Guid? GuestId { get; set; }
    public string? GuestName { get; set; }
    public string? GuestPhone { get; set; }
    public Guid OutletId { get; set; }
    public int PartySize { get; set; }
    public DateTimeOffset ReservationStart { get; set; }
    public DateTimeOffset ReservationEnd { get; set; }
    public string Status { get; set; } = string.Empty;
    public string Source { get; set; } = string.Empty;
    public string Type { get; set; } = "DineIn";
    public string? SpecialRequests { get; set; }
    public string? InternalNotes { get; set; }
    public string ConfirmationCode { get; set; } = string.Empty;
    public List<Guid> TableIds { get; set; } = new();
    public List<Guid> TagIds { get; set; } = new();
    public int AttendedMale { get; set; }
    public int AttendedFemale { get; set; }
    public int AttendedChildren { get; set; }
}

public class CreateReservationRequest
{
    public Guid? GuestId { get; set; }
    public string? GuestName { get; set; }
    public string? GuestPhone { get; set; }
    public string? GuestEmail { get; set; }
    public Guid OutletId { get; set; }
    public int PartySize { get; set; }
    public DateTimeOffset ReservationStart { get; set; }
    public string Source { get; set; } = "Hostess";
    public string? Type { get; set; }
    public string? SpecialRequests { get; set; }
    public string? InternalNotes { get; set; }
    public List<Guid> TableIds { get; set; } = new();
    public List<Guid>? TagIds { get; set; }
    public List<Guid>? GuestTagIds { get; set; }
}

public class UpdateReservationStatusRequest
{
    public string Status { get; set; } = string.Empty;
    public string? Reason { get; set; }
    public decimal? AmountSpent { get; set; }
    
    // Check-in counts (when transitioning to Seated/Completed)
    public int? AttendedMale { get; set; }
    public int? AttendedFemale { get; set; }
    public int? AttendedChildren { get; set; }
}

public class UpdateReservationRequest
{
    public int? PartySize { get; set; }
    public DateTimeOffset? ReservationStart { get; set; }
    public string? Source { get; set; }
    public string? SpecialRequests { get; set; }
    public string? InternalNotes { get; set; }
    public List<Guid>? TagIds { get; set; }
}

public class AssignTableRequest
{
    public List<Guid> TableIds { get; set; } = new();
}

public class ReservationDetailDto : ReservationDto
{
    public string? GuestEmail { get; set; }
    public string? GuestVipStatus { get; set; }
    public DateTimeOffset CreatedAt { get; set; }
    public List<StatusLogDto> StatusHistory { get; set; } = new();
    public List<TableInfoDto> Tables { get; set; } = new();
}

public class StatusLogDto
{
    public string FromStatus { get; set; } = string.Empty;
    public string ToStatus { get; set; } = string.Empty;
    public DateTimeOffset ChangedAt { get; set; }
    public string? Reason { get; set; }
}

public class TableInfoDto
{
    public Guid Id { get; set; }
    public string TableNumber { get; set; } = string.Empty;
    public int Capacity { get; set; }
    public string Shape { get; set; } = string.Empty;
}
