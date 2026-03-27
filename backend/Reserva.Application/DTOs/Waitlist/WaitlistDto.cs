namespace Reserva.Application.DTOs.Waitlist;

public class WaitlistDto
{
    public Guid Id { get; set; }
    public Guid OutletId { get; set; }
    public Guid? GuestId { get; set; }
    public string? GuestName { get; set; }
    public string? GuestPhone { get; set; }
    public int PartySize { get; set; }
    public DateTimeOffset ArrivalTime { get; set; }
    public string Status { get; set; } = "Waiting";
    public int? EstimatedWaitMin { get; set; }
    public DateTimeOffset? NotifiedAt { get; set; }
    public string? Notes { get; set; }
}

public class CreateWaitlistRequest
{
    public Guid OutletId { get; set; }
    public Guid? GuestId { get; set; }
    public string? GuestName { get; set; }
    public string? GuestPhone { get; set; }
    public int PartySize { get; set; }
    public string? Notes { get; set; }
}
