using Microsoft.EntityFrameworkCore;
using Reserva.Application.Interfaces;
using Reserva.Domain.Enums;
using Reserva.Infrastructure.Persistence;

namespace Reserva.Infrastructure.Services;

/// <summary>
/// Implements the fit-score algorithm for optimal table assignment.
/// Minimizes capacity waste while respecting guest preferences and proximity.
/// </summary>
public class TableAssignmentService : ITableAssignmentService
{
    private readonly ReservaDbContext _db;

    public TableAssignmentService(ReservaDbContext db) => _db = db;

    public async Task<IEnumerable<TableSuggestion>> SuggestTablesAsync(TableAssignmentRequest request)
    {
        // Step 1: Get all active tables in the outlet
        var tablesQuery = _db.Tables
            .Include(t => t.Floor)
            .Where(t => t.OutletId == request.OutletId && t.IsActive);

        if (request.PreferredFloorId.HasValue)
        {
            tablesQuery = tablesQuery.Where(t => t.FloorId == request.PreferredFloorId.Value);
        }

        var tables = await tablesQuery.ToListAsync();

        // Step 2: Filter by capacity — capacity >= partySize AND capacity <= partySize + WasteCeiling
        var candidates = tables
            .Where(t => t.Capacity >= request.PartySize
                     && t.Capacity <= request.PartySize + request.WasteCeiling
                     && (t.MinCapacity == 0 || t.MinCapacity <= request.PartySize))
            .ToList();

        // Step 3: Check availability for each candidate
        var suggestions = new List<TableSuggestion>();

        foreach (var table in candidates)
        {
            var isAvailable = await IsTableAvailableAsync(table.Id, request.Start, request.End, request.ExcludeReservationId);
            if (!isAvailable) continue;

            var fitScore = table.Capacity - request.PartySize; // Lower is better

            suggestions.Add(new TableSuggestion
            {
                TableId = table.Id,
                TableNumber = table.TableNumber,
                Capacity = table.Capacity,
                FitScore = fitScore,
                FloorName = table.Floor?.Name ?? "",
                IsCombination = false,
            });
        }

        // Step 4: Sort by fit score (ascending), then by table number for determinism
        suggestions = suggestions
            .OrderBy(s => s.FitScore)
            .ThenBy(s => s.TableNumber)
            .ToList();

        // Step 5: If no single tables found, try combinations
        if (suggestions.Count == 0)
        {
            var combinationSuggestions = await FindCombinationsAsync(request, tables);
            suggestions.AddRange(combinationSuggestions);
        }

        return suggestions.Take(5); // Return top 5 suggestions
    }

    public async Task<bool> IsTableAvailableAsync(Guid tableId, DateTimeOffset start, DateTimeOffset end, Guid? excludeReservationId = null)
    {
        // Check for existing reservations that overlap with [start, end]
        // Overlap condition: existing.start < new.end AND existing.end > new.start
        var hasConflict = await _db.ReservationTables
            .Include(rt => rt.Reservation)
            .AnyAsync(rt => rt.TableId == tableId
                         && (excludeReservationId == null || rt.ReservationId != excludeReservationId)
                         && rt.Reservation.Status != ReservationStatus.Cancelled
                         && rt.Reservation.Status != ReservationStatus.NoShow
                         && rt.Reservation.Status != ReservationStatus.Completed
                         && rt.Reservation.ReservationStart < end
                         && rt.Reservation.ReservationEnd > start);

        if (hasConflict) return false;

        // Check for table blocks
        var isBlocked = await _db.TableBlocks
            .AnyAsync(b => b.TableId == tableId
                        && b.StartAt < end
                        && b.EndAt > start);

        return !isBlocked;
    }

    private async Task<List<TableSuggestion>> FindCombinationsAsync(TableAssignmentRequest request, List<Domain.Entities.Table> tables)
    {
        var suggestions = new List<TableSuggestion>();

        // Find combinable pairs
        var combinableTables = tables.Where(t => t.IsCombinable).ToList();

        for (int i = 0; i < combinableTables.Count; i++)
        {
            for (int j = i + 1; j < combinableTables.Count; j++)
            {
                var t1 = combinableTables[i];
                var t2 = combinableTables[j];

                var combinedCapacity = t1.Capacity + t2.Capacity;

                // Check if combined capacity fits
                if (combinedCapacity < request.PartySize) continue;
                if (combinedCapacity > request.PartySize + request.WasteCeiling) continue;

                // Check both tables are available
                var t1Available = await IsTableAvailableAsync(t1.Id, request.Start, request.End, request.ExcludeReservationId);
                var t2Available = await IsTableAvailableAsync(t2.Id, request.Start, request.End, request.ExcludeReservationId);

                if (!t1Available || !t2Available) continue;

                // Prefer pairs on the same floor
                var sameFloor = t1.FloorId == t2.FloorId;

                suggestions.Add(new TableSuggestion
                {
                    TableId = t1.Id,
                    TableNumber = $"{t1.TableNumber}+{t2.TableNumber}",
                    Capacity = combinedCapacity,
                    FitScore = combinedCapacity - request.PartySize + (sameFloor ? 0 : 5), // Penalty for different floors
                    FloorName = t1.Floor?.Name ?? "",
                    IsCombination = true,
                    CombinedTableIds = new List<Guid> { t1.Id, t2.Id },
                });
            }
        }

        return suggestions.OrderBy(s => s.FitScore).ToList();
    }
}
