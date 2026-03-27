using Microsoft.EntityFrameworkCore;
using Reserva.Application.Interfaces;
using Reserva.Domain.Enums;
using Reserva.Infrastructure.Persistence;

namespace Reserva.Infrastructure.Services;

public class PreShiftReportService : IPreShiftReportService
{
    private readonly ReservaDbContext _db;

    public PreShiftReportService(ReservaDbContext db) => _db = db;

    public async Task<PreShiftReport> GenerateAsync(Guid outletId, DateOnly date, string shift = "dinner")
    {
        var dayStart = new DateTimeOffset(date.ToDateTime(TimeOnly.MinValue), TimeSpan.Zero);
        var dayEnd = dayStart.AddDays(1);

        var reservations = await _db.Reservations
            .Include(r => r.Guest)
                .ThenInclude(g => g!.DietaryRestrictions)
            .Include(r => r.Guest)
                .ThenInclude(g => g!.Notes)
            .Where(r => r.OutletId == outletId
                     && r.ReservationStart >= dayStart
                     && r.ReservationStart < dayEnd
                     && r.Status != ReservationStatus.Cancelled)
            .OrderBy(r => r.ReservationStart)
            .ToListAsync();

        var totalCovers = reservations.Sum(r => r.PartySize);

        var waitlistCount = await _db.WaitlistEntries
            .CountAsync(w => w.OutletId == outletId
                          && w.Status == WaitlistStatus.Waiting);

        var totalTables = await _db.Tables
            .CountAsync(t => t.OutletId == outletId && t.IsActive);

        var vipArrivals = reservations
            .Where(r => r.Guest != null
                     && r.Guest.VipStatus != VipStatus.None
                     && r.Guest.VipStatus != VipStatus.Regular)
            .Select(r => new VipArrival
            {
                GuestName = r.Guest!.Name,
                VipStatus = r.Guest.VipStatus.ToString(),
                VisitCount = r.Guest.VisitCount,
                ReservationTime = r.ReservationStart.ToString("HH:mm"),
                PartySize = r.PartySize,
                Notes = r.Guest.Notes.FirstOrDefault(n => n.IsInternal)?.Note,
            })
            .ToList();

        var birthdayGuests = reservations
            .Where(r => r.Guest?.Birthday != null
                     && Math.Abs(r.Guest.Birthday.Value.DayOfYear - date.DayOfYear) <= 3)
            .Select(r => new BirthdayGuest
            {
                GuestName = r.Guest!.Name,
                ReservationTime = r.ReservationStart.ToString("HH:mm"),
                PartySize = r.PartySize,
            })
            .ToList();

        var specialRequests = reservations
            .Where(r => !string.IsNullOrEmpty(r.SpecialRequests)
                     || (r.Guest?.DietaryRestrictions.Any() == true))
            .Select(r => new SpecialRequestAlert
            {
                GuestName = r.Guest != null ? r.Guest.Name : "Walk-in",
                ReservationTime = r.ReservationStart.ToString("HH:mm"),
                Request = r.SpecialRequests ?? "",
                DietaryRestrictions = r.Guest?.DietaryRestrictions.Select(d => d.Restriction).ToList() ?? new(),
            })
            .ToList();

        var highRiskBookings = reservations
            .Where(r => r.Guest != null && r.Guest.NoShowCount >= 2)
            .Select(r => new HighRiskBooking
            {
                GuestName = r.Guest!.Name,
                ReservationTime = r.ReservationStart.ToString("HH:mm"),
                NoShowCount = r.Guest.NoShowCount,
                Reason = $"Guest has {r.Guest.NoShowCount} previous no-shows",
            })
            .ToList();

        return new PreShiftReport
        {
            OutletId = outletId,
            Date = date,
            Shift = shift,
            TotalReservations = reservations.Count,
            TotalCovers = totalCovers,
            WaitlistCount = waitlistCount,
            AvailableTables = totalTables,
            VipArrivals = vipArrivals,
            BirthdayGuests = birthdayGuests,
            SpecialRequests = specialRequests,
            HighRiskBookings = highRiskBookings,
        };
    }
}
