using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Reserva.Application.Interfaces;
using Reserva.Domain.Enums;
using Reserva.Infrastructure.Persistence;

namespace Reserva.API.Controllers;

[ApiController]
[Route("api/dashboard")]
[Authorize(Policy = "HostessUp")]
public class DashboardController : ControllerBase
{
    private readonly ReservaDbContext _db;
    private readonly ICurrentUserService _currentUser;

    public DashboardController(ReservaDbContext db, ICurrentUserService currentUser)
    {
        _db = db;
        _currentUser = currentUser;
    }

    private static readonly TimeSpan CairoOffset = TimeSpan.FromHours(2);

    private static DateTimeOffset CairoStartOfDay(DateTimeOffset cairoNow)
        => new DateTimeOffset(cairoNow.Date, TimeSpan.Zero).Add(-CairoOffset);

    [HttpGet("stats")]
    public async Task<IActionResult> GetStats(
        [FromQuery] Guid outletId,
        [FromQuery] string? range = "today",
        [FromQuery] string? anchorDate = null,
        [FromQuery] string? from = null,
        [FromQuery] string? to = null)
    {
        var now = DateTimeOffset.UtcNow;
        var cairoNow = now.ToOffset(CairoOffset);
        var todayStart = CairoStartOfDay(cairoNow);
        var todayEnd = todayStart.AddDays(1);

        var rangeKey = (range ?? "today").Trim().ToLowerInvariant();
        var anchor = DateOnly.TryParse(anchorDate, out var parsedAnchor)
            ? parsedAnchor
            : DateOnly.FromDateTime(cairoNow.DateTime);

        DateTimeOffset rangeStart;
        DateTimeOffset rangeEnd;
        string rangeLabel;

        if (rangeKey == "week")
        {
            var anchorDay = anchor.ToDateTime(TimeOnly.MinValue);
            var weekStartDate = anchorDay.AddDays(-(int)anchorDay.DayOfWeek);
            rangeStart = new DateTimeOffset(weekStartDate, TimeSpan.Zero).Add(-CairoOffset);
            rangeEnd = rangeStart.AddDays(7);
            rangeLabel = "This Week";
        }
        else if (rangeKey == "month")
        {
            var monthStart = new DateTime(anchor.Year, anchor.Month, 1);
            rangeStart = new DateTimeOffset(monthStart, TimeSpan.Zero).Add(-CairoOffset);
            rangeEnd = rangeStart.AddMonths(1);
            rangeLabel = "This Month";
        }
        else if (rangeKey == "custom" && DateOnly.TryParse(from, out var fromDate) && DateOnly.TryParse(to, out var toDate) && toDate >= fromDate)
        {
            rangeStart = new DateTimeOffset(fromDate.ToDateTime(TimeOnly.MinValue), TimeSpan.Zero).Add(-CairoOffset);
            rangeEnd = new DateTimeOffset(toDate.AddDays(1).ToDateTime(TimeOnly.MinValue), TimeSpan.Zero).Add(-CairoOffset);
            rangeLabel = "Custom Range";
        }
        else
        {
            rangeStart = todayStart;
            rangeEnd = todayEnd;
            rangeLabel = "Today";
            rangeKey = "today";
        }

        var periodSpan = rangeEnd - rangeStart;
        var previousStart = rangeStart - periodSpan;
        var previousEnd = rangeStart;

        // Today's numbers
        var periodQuery = _db.Reservations
            .Where(r => r.OutletId == outletId && r.ReservationStart >= rangeStart && r.ReservationStart < rangeEnd && r.Status != ReservationStatus.Cancelled);

        var todayReservations = await periodQuery.CountAsync();
        var todayCovers = await periodQuery.Select(r => (int?)r.PartySize).SumAsync() ?? 0;
        var totalRevenue = await _db.Reservations
            .Where(r => r.OutletId == outletId && r.ReservationStart >= rangeStart && r.ReservationStart < rangeEnd && r.Status == ReservationStatus.Completed && r.AmountSpent.HasValue)
            .Select(r => (decimal?)r.AmountSpent)
            .SumAsync() ?? 0m;

        // Yesterday's numbers for % change
        var yesterdayQuery = _db.Reservations
            .Where(r => r.OutletId == outletId && r.ReservationStart >= previousStart && r.ReservationStart < previousEnd && r.Status != ReservationStatus.Cancelled);

        var yesterdayReservations = await yesterdayQuery.CountAsync();
        var yesterdayCovers = await yesterdayQuery.Select(r => (int?)r.PartySize).SumAsync() ?? 0;

        var availableTables = await _db.Tables.CountAsync(t => t.OutletId == outletId && t.IsActive && t.Status == TableStatus.Available);
        var totalTables = await _db.Tables.CountAsync(t => t.OutletId == outletId && t.IsActive);
        var waitlistCount = await _db.WaitlistEntries.CountAsync(w => w.OutletId == outletId && (w.Status == WaitlistStatus.Waiting || w.Status == WaitlistStatus.Notified));
        var totalGuests = await _db.Guests.CountAsync();

        // New customers this week
        var newCustomersThisWeek = await _db.Guests.CountAsync(g => g.CreatedAt >= rangeStart && g.CreatedAt < rangeEnd);
        var newCustomersLastWeek = await _db.Guests.CountAsync(g => g.CreatedAt >= previousStart && g.CreatedAt < previousEnd);

        // Upcoming reservations
        var upcomingReservations = await _db.Reservations
            .Include(r => r.Guest)
            .Include(r => r.ReservationTables)
            .Where(r => r.OutletId == outletId && r.ReservationStart >= now && r.ReservationStart < todayEnd && r.Status == ReservationStatus.Confirmed)
            .OrderBy(r => r.ReservationStart)
            .Take(10)
            .Select(r => new
            {
                r.Id,
                GuestName = r.Guest != null ? r.Guest.Name : "Walk-in",
                r.PartySize,
                r.ReservationStart,
                r.ConfirmationCode,
                Status = r.Status.ToString(),
                Tables = r.ReservationTables.Select(rt => rt.TableId).ToList(),
            })
            .ToListAsync();

        // 7-day chart — fetch raw then group in-memory
        var weekRaw = await _db.Reservations
            .Where(r => r.OutletId == outletId && r.ReservationStart >= rangeStart && r.ReservationStart < rangeEnd && r.Status != ReservationStatus.Cancelled)
            .Select(r => new { r.ReservationStart, r.PartySize, r.Source })
            .ToListAsync();

        var weekData = weekRaw
            .GroupBy(r => r.ReservationStart.ToOffset(CairoOffset).Date)
            .Select(g => new {
                Date = g.Key,
                Reservations = g.Count(r => r.Source != ReservationSource.WalkIn),
                WalkIns = g.Count(r => r.Source == ReservationSource.WalkIn),
                Covers = g.Sum(r => r.PartySize)
            })
            .ToList();

        var rangeDays = Math.Max(1, (int)Math.Ceiling((rangeEnd - rangeStart).TotalDays));
        var chartStartDate = rangeStart.ToOffset(CairoOffset).Date;
        var weekChart = Enumerable.Range(0, rangeDays).Select(i =>
        {
            var d = chartStartDate.AddDays(i);
            var match = weekData.FirstOrDefault(w => w.Date == d);
            return new { date = d.ToString("yyyy-MM-dd"), day = d.ToString("ddd"), reservations = match?.Reservations ?? 0, walkIns = match?.WalkIns ?? 0, covers = match?.Covers ?? 0 };
        }).ToList();

        // Status distribution
        var statusDistribution = await _db.Reservations
            .Where(r => r.OutletId == outletId && r.ReservationStart >= rangeStart && r.ReservationStart < rangeEnd)
            .GroupBy(r => r.Status)
            .Select(g => new { status = g.Key.ToString(), count = g.Count() })
            .ToListAsync();

        // No-show rate (last 30 days)
        var thirtyDaysAgo = todayStart.AddDays(-30);
        var last30Total = await _db.Reservations.CountAsync(r => r.OutletId == outletId && r.ReservationStart >= thirtyDaysAgo && r.ReservationStart < todayEnd);
        var last30NoShow = await _db.Reservations.CountAsync(r => r.OutletId == outletId && r.ReservationStart >= thirtyDaysAgo && r.ReservationStart < todayEnd && r.Status == ReservationStatus.NoShow);

        // Today's full reservation table
        var todayReservationsList = await _db.Reservations
            .Include(r => r.Guest)
            .Include(r => r.ReservationTables).ThenInclude(rt => rt.Table)
            .Where(r => r.OutletId == outletId && r.ReservationStart >= rangeStart && r.ReservationStart < rangeEnd)
            .OrderBy(r => r.ReservationStart)
            .Select(r => new
            {
                r.Id,
                GuestName = r.Guest != null ? r.Guest.Name : "Walk-in",
                GuestPhone = r.Guest != null ? r.Guest.Phone : null,
                r.PartySize,
                r.ReservationStart,
                r.ConfirmationCode,
                Status = r.Status.ToString(),
                Source = r.Source.ToString(),
                TableName = r.ReservationTables.Select(rt => rt.Table.TableNumber).FirstOrDefault(),
            })
            .ToListAsync();

        // Pending confirmation (today)
        var pendingConfirmation = await _db.Reservations
            .Include(r => r.Guest)
            .Include(r => r.ReservationTables).ThenInclude(rt => rt.Table)
            .Where(r => r.OutletId == outletId && r.ReservationStart >= todayStart && r.ReservationStart < todayEnd && r.Status == ReservationStatus.Requested)
            .OrderBy(r => r.ReservationStart)
            .Select(r => new
            {
                r.Id,
                GuestName = r.Guest != null ? r.Guest.Name : "Walk-in",
                r.PartySize,
                r.ReservationStart,
                TableName = r.ReservationTables.Select(rt => rt.Table.TableNumber).FirstOrDefault(),
            })
            .ToListAsync();

        // Future unconfirmed (beyond today)
        var futureUnconfirmed = await _db.Reservations
            .Include(r => r.Guest)
            .Where(r => r.OutletId == outletId && r.ReservationStart >= todayEnd && r.Status == ReservationStatus.Requested)
            .OrderBy(r => r.ReservationStart)
            .Take(15)
            .Select(r => new
            {
                r.Id,
                GuestName = r.Guest != null ? r.Guest.Name : "Walk-in",
                GuestPhone = r.Guest != null ? r.Guest.Phone : null,
                r.PartySize,
                r.ReservationStart,
                Source = r.Source.ToString(),
            })
            .ToListAsync();

        return Ok(new
        {
            todayReservations,
            todayCovers,
            yesterdayReservations,
            yesterdayCovers,
            availableTables,
            totalTables,
            waitlistCount,
            totalGuests,
            newCustomersThisWeek,
            newCustomersLastWeek,
            totalRevenue,
            range = rangeKey,
            rangeLabel,
            rangeStart = rangeStart.ToOffset(CairoOffset).ToString("yyyy-MM-dd"),
            rangeEnd = rangeEnd.AddDays(-1).ToOffset(CairoOffset).ToString("yyyy-MM-dd"),
            noShowRate = last30Total > 0 ? Math.Round((double)last30NoShow / last30Total * 100, 1) : 0,
            upcomingReservations,
            weekChart,
            statusDistribution,
            todayReservationsList,
            pendingConfirmation,
            futureUnconfirmed,
        });
    }

    [HttpGet("outlet-breakdown")]
    public async Task<IActionResult> GetOutletBreakdown()
    {
        var now = DateTimeOffset.UtcNow;
        var cairoNow = now.ToOffset(CairoOffset);
        var startOfDay = CairoStartOfDay(cairoNow);
        var endOfDay = startOfDay.AddDays(1);

        // Only admins/FB managers see all outlets; others see their assigned outlets
        var role = _currentUser.Role;
        var userOutletIds = _currentUser.OutletIds.ToList();
        var isAllAccess = role is "Admin" or "FBManager";

        var outletsQuery = _db.Outlets.Where(o => o.IsActive);
        if (!isAllAccess && userOutletIds.Count > 0)
            outletsQuery = outletsQuery.Where(o => userOutletIds.Contains(o.Id));

        var outlets = await outletsQuery.Select(o => new { o.Id, o.Name }).ToListAsync();

        var outletIds = outlets.Select(o => o.Id).ToList();
        var reservationCounts = await _db.Reservations
            .Where(r => outletIds.Contains(r.OutletId) && r.Status != ReservationStatus.Cancelled)
            .GroupBy(r => r.OutletId)
            .Select(g => new { OutletId = g.Key, Total = g.Count() })
            .ToListAsync();

        var todayCounts = await _db.Reservations
            .Where(r => outletIds.Contains(r.OutletId) && r.ReservationStart >= startOfDay && r.ReservationStart < endOfDay && r.Status != ReservationStatus.Cancelled)
            .GroupBy(r => r.OutletId)
            .Select(g => new { OutletId = g.Key, TodayReservations = g.Count(), TodayCovers = g.Sum(r => r.PartySize) })
            .ToListAsync();

        var result = outlets.Select(o =>
        {
            var rc = reservationCounts.FirstOrDefault(r => r.OutletId == o.Id);
            var tc = todayCounts.FirstOrDefault(t => t.OutletId == o.Id);
            return new
            {
                id = o.Id,
                name = o.Name,
                totalReservations = rc?.Total ?? 0,
                todayReservations = tc?.TodayReservations ?? 0,
                todayCovers = tc?.TodayCovers ?? 0,
            };
        }).ToList();

        return Ok(result);
    }
}
