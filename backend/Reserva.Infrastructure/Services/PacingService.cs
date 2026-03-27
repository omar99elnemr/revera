using Microsoft.EntityFrameworkCore;
using Reserva.Application.Interfaces;
using Reserva.Infrastructure.Persistence;

namespace Reserva.Infrastructure.Services;

public class PacingService : IPacingService
{
    private readonly ReservaDbContext _db;

    public PacingService(ReservaDbContext db) => _db = db;

    public async Task<PacingCheckResult> CheckSlotAvailabilityAsync(Guid outletId, DateTimeOffset slotStart, int partySize)
    {
        var outlet = await _db.Outlets.FindAsync(outletId);
        if (outlet == null)
            return new PacingCheckResult { IsAvailable = false, DenialReason = "Outlet not found" };

        var slotDuration = outlet.SlotDurationMin > 0 ? outlet.SlotDurationMin : 15;
        var slotEnd = slotStart.AddMinutes(slotDuration);

        var slotTimeOnly = TimeOnly.FromTimeSpan(slotStart.TimeOfDay);

        // Check pacing rule overrides for this slot
        var pacingRule = await _db.PacingRules
            .Where(p => p.OutletId == outletId
                     && p.DayOfWeek == (int)slotStart.DayOfWeek
                     && p.SlotStartTime <= slotTimeOnly
                     && p.SlotEndTime > slotTimeOnly)
            .FirstOrDefaultAsync();

        var maxCovers = pacingRule?.MaxCovers ?? outlet.MaxCoversPerSlot;

        // Count current covers in this slot
        var currentCovers = await _db.Reservations
            .Where(r => r.OutletId == outletId
                     && r.ReservationStart >= slotStart
                     && r.ReservationStart < slotEnd
                     && r.Status != Domain.Enums.ReservationStatus.Cancelled
                     && r.Status != Domain.Enums.ReservationStatus.NoShow)
            .SumAsync(r => r.PartySize);

        var largePartyThreshold = outlet.LargePartyThreshold;
        var largePartyWeight = outlet.LargePartyWeight;
        var effectiveCovers = partySize >= largePartyThreshold
            ? (int)(partySize * largePartyWeight)
            : partySize;

        var remaining = maxCovers - currentCovers;
        var isAvailable = (currentCovers + effectiveCovers) <= maxCovers;

        return new PacingCheckResult
        {
            IsAvailable = isAvailable,
            CurrentCovers = currentCovers,
            MaxCovers = maxCovers,
            RemainingCovers = Math.Max(0, remaining),
            DenialReason = isAvailable ? null : $"Slot at {slotStart:HH:mm} has {currentCovers}/{maxCovers} covers. Cannot add {effectiveCovers} more."
        };
    }

    public async Task<IEnumerable<SlotAvailability>> GetDayAvailabilityAsync(Guid outletId, DateOnly date)
    {
        var outlet = await _db.Outlets.FindAsync(outletId);
        if (outlet == null) return Enumerable.Empty<SlotAvailability>();

        var slotDuration = outlet.SlotDurationMin > 0 ? outlet.SlotDurationMin : 15;

        var blackout = await _db.BlackoutDates
            .AnyAsync(b => b.OutletId == outletId && b.Date == date);
        if (blackout)
            return Enumerable.Empty<SlotAvailability>();

        var hours = await _db.OutletHours
            .FirstOrDefaultAsync(h => h.OutletId == outletId && h.DayOfWeek == (int)date.DayOfWeek);

        TimeOnly openTime, closeTime;
        if (hours != null && !hours.IsClosed)
        {
            openTime = hours.OpenTime;
            closeTime = hours.CloseTime;
        }
        else if (hours?.IsClosed == true)
        {
            return Enumerable.Empty<SlotAvailability>();
        }
        else
        {
            openTime = outlet.OpenTime;
            closeTime = outlet.CloseTime;
        }

        var slots = new List<SlotAvailability>();
        var current = openTime;

        while (current < closeTime)
        {
            var slotStart = new DateTimeOffset(date.ToDateTime(current), TimeSpan.Zero);
            var maxCovers = outlet.MaxCoversPerSlot;

            var pacingRule = await _db.PacingRules
                .Where(p => p.OutletId == outletId
                         && p.DayOfWeek == (int)date.DayOfWeek
                         && p.SlotStartTime <= current
                         && p.SlotEndTime > current)
                .FirstOrDefaultAsync();

            if (pacingRule != null)
                maxCovers = pacingRule.MaxCovers;

            var currentCovers = await _db.Reservations
                .Where(r => r.OutletId == outletId
                         && r.ReservationStart >= slotStart
                         && r.ReservationStart < slotStart.AddMinutes(slotDuration)
                         && r.Status != Domain.Enums.ReservationStatus.Cancelled
                         && r.Status != Domain.Enums.ReservationStatus.NoShow)
                .SumAsync(r => r.PartySize);

            var remaining = Math.Max(0, maxCovers - currentCovers);

            slots.Add(new SlotAvailability
            {
                Time = current.ToString("HH:mm"),
                AvailableCovers = remaining,
                PacingRemaining = remaining,
                IsAvailable = remaining > 0,
            });

            current = current.AddMinutes(slotDuration);
        }

        return slots;
    }
}
