namespace Reserva.Application.Interfaces;

/// <summary>
/// Pacing service enforces cover limits per time slot to prevent kitchen/service overload.
/// </summary>
public interface IPacingService
{
    /// <summary>Check if a time slot can accept additional covers</summary>
    Task<PacingCheckResult> CheckSlotAvailabilityAsync(Guid outletId, DateTimeOffset slotStart, int partySize);

    /// <summary>Get all slot availability for a date</summary>
    Task<IEnumerable<SlotAvailability>> GetDayAvailabilityAsync(Guid outletId, DateOnly date);
}

public class PacingCheckResult
{
    public bool IsAvailable { get; set; }
    public int CurrentCovers { get; set; }
    public int MaxCovers { get; set; }
    public int RemainingCovers { get; set; }
    public string? DenialReason { get; set; }
}

public class SlotAvailability
{
    public string Time { get; set; } = string.Empty;
    public int AvailableCovers { get; set; }
    public int PacingRemaining { get; set; }
    public bool IsAvailable { get; set; }
}
