namespace Reserva.Application.Interfaces;

/// <summary>
/// Table assignment service implements the fit-score algorithm for optimal table selection.
/// Minimizes capacity waste while respecting guest preferences and floor plan proximity.
/// </summary>
public interface ITableAssignmentService
{
    /// <summary>Get the best table suggestion(s) for a booking</summary>
    Task<IEnumerable<TableSuggestion>> SuggestTablesAsync(TableAssignmentRequest request);

    /// <summary>Check if a specific table is available for a time range</summary>
    Task<bool> IsTableAvailableAsync(Guid tableId, DateTimeOffset start, DateTimeOffset end, Guid? excludeReservationId = null);
}

public class TableAssignmentRequest
{
    public Guid OutletId { get; set; }
    public int PartySize { get; set; }
    public DateTimeOffset Start { get; set; }
    public DateTimeOffset End { get; set; }
    public string? SeatingPreference { get; set; }
    public Guid? PreferredFloorId { get; set; }
    public int WasteCeiling { get; set; } = 3;
    public Guid? ExcludeReservationId { get; set; }
}

public class TableSuggestion
{
    public Guid TableId { get; set; }
    public string TableNumber { get; set; } = string.Empty;
    public int Capacity { get; set; }
    public int FitScore { get; set; } // Lower = better (capacity - partySize)
    public string FloorName { get; set; } = string.Empty;
    public bool IsCombination { get; set; }
    public List<Guid>? CombinedTableIds { get; set; }
}
