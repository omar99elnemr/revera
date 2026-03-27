using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Reserva.Application.Interfaces;
using Reserva.Domain.Enums;
using Reserva.Infrastructure.Persistence;

namespace Reserva.API.Controllers;

[ApiController]
[Route("api/reports")]
[Authorize(Policy = "ManagerUp")]
public class ReportsController : ControllerBase
{
    private readonly ReservaDbContext _db;
    private readonly IPreShiftReportService _preShiftReportService;

    public ReportsController(ReservaDbContext db, IPreShiftReportService preShiftReportService)
    {
        _db = db;
        _preShiftReportService = preShiftReportService;
    }

    [HttpGet("summary")]
    public async Task<IActionResult> GetSummary(
        [FromQuery] Guid outletId,
        [FromQuery] string from,
        [FromQuery] string to)
    {
        if (!DateOnly.TryParse(from, out var fromDate) || !DateOnly.TryParse(to, out var toDate))
            return BadRequest(new { message = "Invalid date range" });

        var start = new DateTimeOffset(fromDate.ToDateTime(TimeOnly.MinValue), TimeSpan.Zero).AddHours(-2);
        var end = new DateTimeOffset(toDate.AddDays(1).ToDateTime(TimeOnly.MinValue), TimeSpan.Zero).AddHours(-2);

        var reservations = await _db.Reservations
            .Where(r => r.OutletId == outletId && r.ReservationStart >= start && r.ReservationStart < end)
            .ToListAsync();

        var totalReservations = reservations.Count;
        var confirmedCount = reservations.Count(r => r.Status == ReservationStatus.Confirmed || r.Status == ReservationStatus.Seated || r.Status == ReservationStatus.Completed);
        var cancelledCount = reservations.Count(r => r.Status == ReservationStatus.Cancelled);
        var noShowCount = reservations.Count(r => r.Status == ReservationStatus.NoShow);
        var totalCovers = reservations.Where(r => r.Status != ReservationStatus.Cancelled).Sum(r => r.PartySize);
        var avgPartySize = confirmedCount > 0 ? Math.Round((double)totalCovers / confirmedCount, 1) : 0;

        var walkInCount = reservations.Count(r => r.Source == ReservationSource.WalkIn);
        var onlineCount = reservations.Count(r => r.Source == ReservationSource.Online);
        var phoneCount = reservations.Count(r => r.Source == ReservationSource.Phone);
        var hostessCount = reservations.Count(r => r.Source == ReservationSource.Hostess);

        var cancellationRate = totalReservations > 0 ? Math.Round(100.0 * cancelledCount / totalReservations, 1) : 0;
        var noShowRate = totalReservations > 0 ? Math.Round(100.0 * noShowCount / totalReservations, 1) : 0;

        var completedRevenue = reservations.Where(r => r.Status == ReservationStatus.Completed && r.AmountSpent.HasValue).Sum(r => r.AmountSpent!.Value);
        var avgSpendPerCover = totalCovers > 0 ? Math.Round((double)completedRevenue / totalCovers, 2) : 0;
        var completedCount = reservations.Count(r => r.Status == ReservationStatus.Completed);

        return Ok(new
        {
            totalReservations,
            confirmedCount,
            cancelledCount,
            noShowCount,
            completedCount,
            totalCovers,
            avgPartySize,
            cancellationRate,
            noShowRate,
            totalRevenue = completedRevenue,
            avgSpendPerCover,
            sourceBreakdown = new { walkIn = walkInCount, online = onlineCount, phone = phoneCount, hostess = hostessCount },
        });
    }

    [HttpGet("daily-covers")]
    public async Task<IActionResult> GetDailyCovers(
        [FromQuery] Guid outletId,
        [FromQuery] string from,
        [FromQuery] string to)
    {
        if (!DateOnly.TryParse(from, out var fromDate) || !DateOnly.TryParse(to, out var toDate))
            return BadRequest(new { message = "Invalid date range" });

        var cairoOffset = TimeSpan.FromHours(2);
        var start = new DateTimeOffset(fromDate.ToDateTime(TimeOnly.MinValue), TimeSpan.Zero).AddHours(-2);
        var end = new DateTimeOffset(toDate.AddDays(1).ToDateTime(TimeOnly.MinValue), TimeSpan.Zero).AddHours(-2);

        var reservations = await _db.Reservations
            .Where(r => r.OutletId == outletId && r.ReservationStart >= start && r.ReservationStart < end && r.Status != ReservationStatus.Cancelled)
            .Select(r => new { r.ReservationStart, r.PartySize })
            .ToListAsync();

        var days = new List<object>();
        for (var d = fromDate; d <= toDate; d = d.AddDays(1))
        {
            var dayStart = new DateTimeOffset(d.ToDateTime(TimeOnly.MinValue), TimeSpan.Zero).AddHours(-2);
            var dayEnd = dayStart.AddDays(1);
            var dayReservations = reservations.Where(r => r.ReservationStart >= dayStart && r.ReservationStart < dayEnd).ToList();
            days.Add(new
            {
                date = d.ToString("yyyy-MM-dd"),
                reservations = dayReservations.Count,
                covers = dayReservations.Sum(r => r.PartySize),
            });
        }

        return Ok(days);
    }

    [HttpGet("hourly-distribution")]
    public async Task<IActionResult> GetHourlyDistribution(
        [FromQuery] Guid outletId,
        [FromQuery] string from,
        [FromQuery] string to)
    {
        if (!DateOnly.TryParse(from, out var fromDate) || !DateOnly.TryParse(to, out var toDate))
            return BadRequest(new { message = "Invalid date range" });

        var cairoOffset = TimeSpan.FromHours(2);
        var start = new DateTimeOffset(fromDate.ToDateTime(TimeOnly.MinValue), TimeSpan.Zero).AddHours(-2);
        var end = new DateTimeOffset(toDate.AddDays(1).ToDateTime(TimeOnly.MinValue), TimeSpan.Zero).AddHours(-2);

        var rawReservations = await _db.Reservations
            .Where(r => r.OutletId == outletId && r.ReservationStart >= start && r.ReservationStart < end && r.Status != ReservationStatus.Cancelled)
            .Select(r => new { r.ReservationStart, r.PartySize })
            .ToListAsync();

        var reservations = rawReservations.Select(r => new { Hour = r.ReservationStart.ToOffset(cairoOffset).Hour, r.PartySize }).ToList();

        var hourly = Enumerable.Range(0, 24).Select(h => new
        {
            hour = h,
            label = $"{h:D2}:00",
            reservations = reservations.Count(r => r.Hour == h),
            covers = reservations.Where(r => r.Hour == h).Sum(r => r.PartySize),
        }).Where(h => h.reservations > 0).ToList();

        return Ok(hourly);
    }

    [HttpGet("top-guests")]
    public async Task<IActionResult> GetTopGuests(
        [FromQuery] Guid outletId,
        [FromQuery] string from,
        [FromQuery] string to,
        [FromQuery] int limit = 10)
    {
        if (!DateOnly.TryParse(from, out var fromDate) || !DateOnly.TryParse(to, out var toDate))
            return BadRequest(new { message = "Invalid date range" });

        var start = new DateTimeOffset(fromDate.ToDateTime(TimeOnly.MinValue), TimeSpan.Zero).AddHours(-2);
        var end = new DateTimeOffset(toDate.AddDays(1).ToDateTime(TimeOnly.MinValue), TimeSpan.Zero).AddHours(-2);

        var topGuests = await _db.Reservations
            .Where(r => r.OutletId == outletId && r.ReservationStart >= start && r.ReservationStart < end
                && r.GuestId != null && r.Status != ReservationStatus.Cancelled)
            .GroupBy(r => r.GuestId)
            .Select(g => new
            {
                GuestId = g.Key,
                Visits = g.Count(),
                TotalCovers = g.Sum(r => r.PartySize),
            })
            .OrderByDescending(g => g.Visits)
            .Take(limit)
            .ToListAsync();

        var guestIds = topGuests.Select(g => g.GuestId).ToList();
        var guests = await _db.Guests
            .Where(g => guestIds.Contains(g.Id))
            .Select(g => new { g.Id, g.Name, g.Phone, VipStatus = g.VipStatus.ToString() })
            .ToListAsync();

        var result = topGuests.Select(tg =>
        {
            var guest = guests.FirstOrDefault(g => g.Id == tg.GuestId);
            return new
            {
                guestId = tg.GuestId,
                name = guest?.Name ?? "Unknown",
                phone = guest?.Phone,
                vipStatus = guest?.VipStatus ?? "None",
                visits = tg.Visits,
                totalCovers = tg.TotalCovers,
            };
        }).ToList();

        return Ok(result);
    }

    [HttpGet("table-utilization")]
    public async Task<IActionResult> GetTableUtilization(
        [FromQuery] Guid outletId,
        [FromQuery] string from,
        [FromQuery] string to)
    {
        if (!DateOnly.TryParse(from, out var fromDate) || !DateOnly.TryParse(to, out var toDate))
            return BadRequest(new { message = "Invalid date range" });

        var start = new DateTimeOffset(fromDate.ToDateTime(TimeOnly.MinValue), TimeSpan.Zero).AddHours(-2);
        var end = new DateTimeOffset(toDate.AddDays(1).ToDateTime(TimeOnly.MinValue), TimeSpan.Zero).AddHours(-2);

        var tables = await _db.Tables
            .Where(t => t.OutletId == outletId && t.IsActive)
            .Select(t => new { t.Id, t.TableNumber, t.Capacity })
            .ToListAsync();

        var reservationTables = await _db.ReservationTables
            .Include(rt => rt.Reservation)
            .Where(rt => rt.Reservation.OutletId == outletId
                && rt.Reservation.ReservationStart >= start
                && rt.Reservation.ReservationStart < end
                && rt.Reservation.Status != ReservationStatus.Cancelled)
            .GroupBy(rt => rt.TableId)
            .Select(g => new { TableId = g.Key, BookingCount = g.Count() })
            .ToListAsync();

        var result = tables.Select(t =>
        {
            var rt = reservationTables.FirstOrDefault(r => r.TableId == t.Id);
            return new
            {
                tableId = t.Id,
                tableNumber = t.TableNumber,
                capacity = t.Capacity,
                bookings = rt?.BookingCount ?? 0,
            };
        }).OrderByDescending(t => t.bookings).ToList();

        return Ok(result);
    }

    [HttpGet("top-spenders")]
    public async Task<IActionResult> GetTopSpenders(
        [FromQuery] Guid outletId,
        [FromQuery] string from,
        [FromQuery] string to,
        [FromQuery] int limit = 10)
    {
        if (!DateOnly.TryParse(from, out var fromDate) || !DateOnly.TryParse(to, out var toDate))
            return BadRequest(new { message = "Invalid date range" });

        var start = new DateTimeOffset(fromDate.ToDateTime(TimeOnly.MinValue), TimeSpan.Zero).AddHours(-2);
        var end = new DateTimeOffset(toDate.AddDays(1).ToDateTime(TimeOnly.MinValue), TimeSpan.Zero).AddHours(-2);

        var topSpenders = await _db.Reservations
            .Where(r => r.OutletId == outletId && r.ReservationStart >= start && r.ReservationStart < end
                && r.GuestId != null && r.Status == ReservationStatus.Completed && r.AmountSpent.HasValue)
            .GroupBy(r => r.GuestId)
            .Select(g => new
            {
                GuestId = g.Key,
                TotalSpent = g.Sum(r => r.AmountSpent!.Value),
                Visits = g.Count(),
            })
            .OrderByDescending(g => g.TotalSpent)
            .Take(limit)
            .ToListAsync();

        var guestIds = topSpenders.Select(g => g.GuestId).ToList();
        var guests = await _db.Guests
            .Where(g => guestIds.Contains(g.Id))
            .Select(g => new { g.Id, g.Name, g.Phone, VipStatus = g.VipStatus.ToString(), g.LifetimeSpend })
            .ToListAsync();

        var result = topSpenders.Select(ts =>
        {
            var guest = guests.FirstOrDefault(g => g.Id == ts.GuestId);
            return new
            {
                guestId = ts.GuestId,
                name = guest?.Name ?? "Unknown",
                phone = guest?.Phone,
                vipStatus = guest?.VipStatus ?? "None",
                totalSpent = ts.TotalSpent,
                visits = ts.Visits,
                lifetimeSpend = guest?.LifetimeSpend ?? 0m,
            };
        }).ToList();

        return Ok(result);
    }

    [HttpGet("day-of-week")]
    public async Task<IActionResult> GetDayOfWeekBreakdown(
        [FromQuery] Guid outletId,
        [FromQuery] string from,
        [FromQuery] string to)
    {
        if (!DateOnly.TryParse(from, out var fromDate) || !DateOnly.TryParse(to, out var toDate))
            return BadRequest(new { message = "Invalid date range" });

        var cairoOffset = TimeSpan.FromHours(2);
        var start = new DateTimeOffset(fromDate.ToDateTime(TimeOnly.MinValue), TimeSpan.Zero).AddHours(-2);
        var end = new DateTimeOffset(toDate.AddDays(1).ToDateTime(TimeOnly.MinValue), TimeSpan.Zero).AddHours(-2);

        var rawReservations = await _db.Reservations
            .Where(r => r.OutletId == outletId && r.ReservationStart >= start && r.ReservationStart < end && r.Status != ReservationStatus.Cancelled)
            .Select(r => new { r.ReservationStart, r.PartySize })
            .ToListAsync();

        var reservations = rawReservations.Select(r => new { DayOfWeek = r.ReservationStart.ToOffset(cairoOffset).DayOfWeek, r.PartySize }).ToList();

        var dayNames = new[] { "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday" };
        var result = Enumerable.Range(0, 7).Select(d =>
        {
            var dayReservations = reservations.Where(r => (int)r.DayOfWeek == d).ToList();
            return new
            {
                day = dayNames[d],
                dayIndex = d,
                reservations = dayReservations.Count,
                covers = dayReservations.Sum(r => r.PartySize),
            };
        }).ToList();

        return Ok(result);
    }

    // ── New Customers Per Month ──
    [HttpGet("new-customers-per-month")]
    public async Task<IActionResult> GetNewCustomersPerMonth(
        [FromQuery] string from,
        [FromQuery] string to)
    {
        if (!DateOnly.TryParse(from, out var fromDate) || !DateOnly.TryParse(to, out var toDate))
            return BadRequest(new { message = "Invalid date range" });

        var start = new DateTimeOffset(fromDate.ToDateTime(TimeOnly.MinValue), TimeSpan.Zero);
        var end = new DateTimeOffset(toDate.AddDays(1).ToDateTime(TimeOnly.MinValue), TimeSpan.Zero);

        var guests = await _db.Guests
            .Where(g => g.CreatedAt >= start && g.CreatedAt < end)
            .Select(g => new { g.CreatedAt })
            .ToListAsync();

        var grouped = guests
            .GroupBy(g => new { g.CreatedAt.Year, g.CreatedAt.Month })
            .Select(g => new
            {
                year = g.Key.Year,
                month = g.Key.Month,
                label = $"{g.Key.Year}-{g.Key.Month:D2}",
                count = g.Count(),
            })
            .OrderBy(g => g.year).ThenBy(g => g.month)
            .ToList();

        return Ok(grouped);
    }

    // ── Walkins vs Reserved ──
    [HttpGet("walkins-vs-reserved")]
    public async Task<IActionResult> GetWalkinsVsReserved(
        [FromQuery] Guid outletId,
        [FromQuery] string from,
        [FromQuery] string to)
    {
        if (!DateOnly.TryParse(from, out var fromDate) || !DateOnly.TryParse(to, out var toDate))
            return BadRequest(new { message = "Invalid date range" });

        var start = new DateTimeOffset(fromDate.ToDateTime(TimeOnly.MinValue), TimeSpan.Zero).AddHours(-2);
        var end = new DateTimeOffset(toDate.AddDays(1).ToDateTime(TimeOnly.MinValue), TimeSpan.Zero).AddHours(-2);

        var reservations = await _db.Reservations
            .Where(r => r.OutletId == outletId && r.ReservationStart >= start && r.ReservationStart < end
                && r.Status != ReservationStatus.Cancelled)
            .Select(r => new { r.ReservationStart, r.Source, r.PartySize })
            .ToListAsync();

        var days = new List<object>();
        for (var d = fromDate; d <= toDate; d = d.AddDays(1))
        {
            var dayStart = new DateTimeOffset(d.ToDateTime(TimeOnly.MinValue), TimeSpan.Zero).AddHours(-2);
            var dayEnd = dayStart.AddDays(1);
            var dayRes = reservations.Where(r => r.ReservationStart >= dayStart && r.ReservationStart < dayEnd).ToList();
            days.Add(new
            {
                date = d.ToString("yyyy-MM-dd"),
                walkins = dayRes.Count(r => r.Source == ReservationSource.WalkIn),
                reserved = dayRes.Count(r => r.Source != ReservationSource.WalkIn),
                walkinCovers = dayRes.Where(r => r.Source == ReservationSource.WalkIn).Sum(r => r.PartySize),
                reservedCovers = dayRes.Where(r => r.Source != ReservationSource.WalkIn).Sum(r => r.PartySize),
            });
        }

        return Ok(days);
    }

    // ── Detailed Summary of Specific Day ──
    [HttpGet("daily-detail")]
    public async Task<IActionResult> GetDailyDetail(
        [FromQuery] Guid outletId,
        [FromQuery] string date)
    {
        if (!DateOnly.TryParse(date, out var targetDate))
            return BadRequest(new { message = "Invalid date" });

        var start = new DateTimeOffset(targetDate.ToDateTime(TimeOnly.MinValue), TimeSpan.Zero).AddHours(-2);
        var end = start.AddDays(1);

        var reservations = await _db.Reservations
            .Include(r => r.Guest)
            .Where(r => r.OutletId == outletId && r.ReservationStart >= start && r.ReservationStart < end)
            .OrderBy(r => r.ReservationStart)
            .Select(r => new
            {
                r.Id,
                r.ConfirmationCode,
                guestName = r.Guest != null ? r.Guest.Name : "Walk-in",
                guestPhone = r.Guest != null ? r.Guest.Phone : null,
                r.PartySize,
                r.ReservationStart,
                status = r.Status.ToString(),
                source = r.Source.ToString(),
                type = r.Type.ToString(),
                r.AmountSpent,
            })
            .ToListAsync();

        var totalCovers = reservations.Where(r => r.status != "Cancelled").Sum(r => r.PartySize);
        var totalRevenue = reservations.Where(r => r.status == "Completed" && r.AmountSpent.HasValue).Sum(r => r.AmountSpent!.Value);

        return Ok(new
        {
            date = targetDate.ToString("yyyy-MM-dd"),
            totalReservations = reservations.Count,
            totalCovers,
            totalRevenue,
            byStatus = reservations.GroupBy(r => r.status).Select(g => new { status = g.Key, count = g.Count() }),
            bySource = reservations.GroupBy(r => r.source).Select(g => new { source = g.Key, count = g.Count() }),
            reservations,
        });
    }

    // ── Venue Total Reservations ──
    [HttpGet("venue-totals")]
    public async Task<IActionResult> GetVenueTotals(
        [FromQuery] string from,
        [FromQuery] string to)
    {
        if (!DateOnly.TryParse(from, out var fromDate) || !DateOnly.TryParse(to, out var toDate))
            return BadRequest(new { message = "Invalid date range" });

        var start = new DateTimeOffset(fromDate.ToDateTime(TimeOnly.MinValue), TimeSpan.Zero).AddHours(-2);
        var end = new DateTimeOffset(toDate.AddDays(1).ToDateTime(TimeOnly.MinValue), TimeSpan.Zero).AddHours(-2);

        var outlets = await _db.Outlets.Where(o => o.IsActive).Select(o => new { o.Id, o.Name }).ToListAsync();

        var reservations = await _db.Reservations
            .Where(r => r.ReservationStart >= start && r.ReservationStart < end)
            .GroupBy(r => r.OutletId)
            .Select(g => new
            {
                outletId = g.Key,
                total = g.Count(),
                completed = g.Count(r => r.Status == ReservationStatus.Completed),
                cancelled = g.Count(r => r.Status == ReservationStatus.Cancelled),
                noShow = g.Count(r => r.Status == ReservationStatus.NoShow),
                covers = g.Where(r => r.Status != ReservationStatus.Cancelled).Sum(r => r.PartySize),
                revenue = g.Where(r => r.Status == ReservationStatus.Completed && r.AmountSpent.HasValue).Sum(r => r.AmountSpent!.Value),
            })
            .ToListAsync();

        var result = outlets.Select(o =>
        {
            var r = reservations.FirstOrDefault(r => r.outletId == o.Id);
            return new
            {
                outletId = o.Id,
                outletName = o.Name,
                total = r?.total ?? 0,
                completed = r?.completed ?? 0,
                cancelled = r?.cancelled ?? 0,
                noShow = r?.noShow ?? 0,
                covers = r?.covers ?? 0,
                revenue = r?.revenue ?? 0m,
            };
        }).ToList();

        return Ok(result);
    }

    // ── All Customers Report ──
    [HttpGet("all-customers")]
    public async Task<IActionResult> GetAllCustomers(
        [FromQuery] string? vipStatus,
        [FromQuery] string? sortBy,
        [FromQuery] int limit = 100)
    {
        var query = _db.Guests.AsQueryable();

        if (!string.IsNullOrEmpty(vipStatus) && Enum.TryParse<VipStatus>(vipStatus, true, out var parsedVip))
            query = query.Where(g => g.VipStatus == parsedVip);

        query = sortBy switch
        {
            "spend" => query.OrderByDescending(g => g.LifetimeSpend ?? 0),
            "visits" => query.OrderByDescending(g => g.VisitCount),
            "noshow" => query.OrderByDescending(g => g.NoShowCount),
            "recent" => query.OrderByDescending(g => g.LastVisitAt),
            _ => query.OrderByDescending(g => g.CreatedAt),
        };

        var customers = await query
            .Take(limit)
            .Select(g => new
            {
                g.Id,
                g.Name,
                g.Phone,
                g.Email,
                vipStatus = g.VipStatus.ToString(),
                g.VisitCount,
                g.NoShowCount,
                g.CancellationCount,
                g.LifetimeSpend,
                averageSpend = g.VisitCount > 0 && g.LifetimeSpend.HasValue ? Math.Round(g.LifetimeSpend.Value / g.VisitCount, 2) : 0m,
                g.LastVisitAt,
                g.IsBlocked,
                g.CreatedAt,
            })
            .ToListAsync();

        return Ok(customers);
    }

    // ── Monthly Visits Report ──
    [HttpGet("monthly-visits")]
    public async Task<IActionResult> GetMonthlyVisits(
        [FromQuery] Guid outletId,
        [FromQuery] string from,
        [FromQuery] string to)
    {
        if (!DateOnly.TryParse(from, out var fromDate) || !DateOnly.TryParse(to, out var toDate))
            return BadRequest(new { message = "Invalid date range" });

        var start = new DateTimeOffset(fromDate.ToDateTime(TimeOnly.MinValue), TimeSpan.Zero).AddHours(-2);
        var end = new DateTimeOffset(toDate.AddDays(1).ToDateTime(TimeOnly.MinValue), TimeSpan.Zero).AddHours(-2);

        var reservations = await _db.Reservations
            .Where(r => r.OutletId == outletId && r.ReservationStart >= start && r.ReservationStart < end
                && r.Status != ReservationStatus.Cancelled)
            .Select(r => new { r.ReservationStart, r.PartySize, r.Source, r.AmountSpent, r.Status })
            .ToListAsync();

        var grouped = reservations
            .GroupBy(r => new { r.ReservationStart.Year, r.ReservationStart.Month })
            .Select(g => new
            {
                year = g.Key.Year,
                month = g.Key.Month,
                label = $"{g.Key.Year}-{g.Key.Month:D2}",
                reservations = g.Count(),
                covers = g.Sum(r => r.PartySize),
                walkins = g.Count(r => r.Source == ReservationSource.WalkIn),
                online = g.Count(r => r.Source == ReservationSource.Online),
                revenue = g.Where(r => r.Status == ReservationStatus.Completed && r.AmountSpent.HasValue).Sum(r => r.AmountSpent!.Value),
            })
            .OrderBy(g => g.year).ThenBy(g => g.month)
            .ToList();

        return Ok(grouped);
    }

    // ── Advanced Revenue Report ──
    [HttpGet("advanced-revenue")]
    public async Task<IActionResult> GetAdvancedRevenue(
        [FromQuery] Guid outletId,
        [FromQuery] string from,
        [FromQuery] string to)
    {
        if (!DateOnly.TryParse(from, out var fromDate) || !DateOnly.TryParse(to, out var toDate))
            return BadRequest(new { message = "Invalid date range" });

        var start = new DateTimeOffset(fromDate.ToDateTime(TimeOnly.MinValue), TimeSpan.Zero).AddHours(-2);
        var end = new DateTimeOffset(toDate.AddDays(1).ToDateTime(TimeOnly.MinValue), TimeSpan.Zero).AddHours(-2);

        var reservations = await _db.Reservations
            .Where(r => r.OutletId == outletId && r.ReservationStart >= start && r.ReservationStart < end
                && r.Status == ReservationStatus.Completed)
            .Select(r => new { r.ReservationStart, r.PartySize, r.AmountSpent, r.Source, r.Type })
            .ToListAsync();

        var totalRevenue = reservations.Where(r => r.AmountSpent.HasValue).Sum(r => r.AmountSpent!.Value);
        var totalCovers = reservations.Sum(r => r.PartySize);
        var avgPerCover = totalCovers > 0 ? Math.Round((double)totalRevenue / totalCovers, 2) : 0;
        var avgPerReservation = reservations.Count > 0 ? Math.Round((double)totalRevenue / reservations.Count, 2) : 0;

        var bySource = reservations
            .GroupBy(r => r.Source.ToString())
            .Select(g => new
            {
                source = g.Key,
                count = g.Count(),
                revenue = g.Where(r => r.AmountSpent.HasValue).Sum(r => r.AmountSpent!.Value),
                covers = g.Sum(r => r.PartySize),
            }).ToList();

        var byType = reservations
            .GroupBy(r => r.Type.ToString())
            .Select(g => new
            {
                type = g.Key,
                count = g.Count(),
                revenue = g.Where(r => r.AmountSpent.HasValue).Sum(r => r.AmountSpent!.Value),
                covers = g.Sum(r => r.PartySize),
            }).ToList();

        var dailyRevenue = new List<object>();
        for (var d = fromDate; d <= toDate; d = d.AddDays(1))
        {
            var dayStart = new DateTimeOffset(d.ToDateTime(TimeOnly.MinValue), TimeSpan.Zero).AddHours(-2);
            var dayEnd = dayStart.AddDays(1);
            var dayRes = reservations.Where(r => r.ReservationStart >= dayStart && r.ReservationStart < dayEnd).ToList();
            if (dayRes.Count > 0)
            {
                dailyRevenue.Add(new
                {
                    date = d.ToString("yyyy-MM-dd"),
                    reservations = dayRes.Count,
                    covers = dayRes.Sum(r => r.PartySize),
                    revenue = dayRes.Where(r => r.AmountSpent.HasValue).Sum(r => r.AmountSpent!.Value),
                });
            }
        }

        return Ok(new
        {
            totalRevenue,
            totalReservations = reservations.Count,
            totalCovers,
            avgPerCover,
            avgPerReservation,
            bySource,
            byType,
            dailyRevenue,
        });
    }

    // ── Attended vs Walkins (aggregate) ──
    [HttpGet("attended-vs-walkins")]
    public async Task<IActionResult> GetAttendedVsWalkins(
        [FromQuery] Guid outletId,
        [FromQuery] string from,
        [FromQuery] string to)
    {
        if (!DateOnly.TryParse(from, out var fromDate) || !DateOnly.TryParse(to, out var toDate))
            return BadRequest(new { message = "Invalid date range" });

        var start = new DateTimeOffset(fromDate.ToDateTime(TimeOnly.MinValue), TimeSpan.Zero).AddHours(-2);
        var end = new DateTimeOffset(toDate.AddDays(1).ToDateTime(TimeOnly.MinValue), TimeSpan.Zero).AddHours(-2);

        var reservations = await _db.Reservations
            .Where(r => r.OutletId == outletId && r.ReservationStart >= start && r.ReservationStart < end)
            .Select(r => new { r.Status, r.Source, r.PartySize })
            .ToListAsync();

        var attended = reservations.Where(r => r.Status == ReservationStatus.Completed || r.Status == ReservationStatus.Seated).ToList();
        var walkinAttended = attended.Where(r => r.Source == ReservationSource.WalkIn).ToList();
        var reservedAttended = attended.Where(r => r.Source != ReservationSource.WalkIn).ToList();

        return Ok(new
        {
            totalAttended = attended.Count,
            totalAttendedCovers = attended.Sum(r => r.PartySize),
            walkinAttended = walkinAttended.Count,
            walkinCovers = walkinAttended.Sum(r => r.PartySize),
            reservedAttended = reservedAttended.Count,
            reservedCovers = reservedAttended.Sum(r => r.PartySize),
            noShows = reservations.Count(r => r.Status == ReservationStatus.NoShow),
            cancelled = reservations.Count(r => r.Status == ReservationStatus.Cancelled),
        });
    }

    // ── Regular vs New Customers Per Month ──
    [HttpGet("regular-vs-new")]
    public async Task<IActionResult> GetRegularVsNew(
        [FromQuery] Guid outletId,
        [FromQuery] string from,
        [FromQuery] string to)
    {
        if (!DateOnly.TryParse(from, out var fromDate) || !DateOnly.TryParse(to, out var toDate))
            return BadRequest(new { message = "Invalid date range" });

        var start = new DateTimeOffset(fromDate.ToDateTime(TimeOnly.MinValue), TimeSpan.Zero).AddHours(-2);
        var end = new DateTimeOffset(toDate.AddDays(1).ToDateTime(TimeOnly.MinValue), TimeSpan.Zero).AddHours(-2);

        var reservations = await _db.Reservations
            .Where(r => r.OutletId == outletId && r.ReservationStart >= start && r.ReservationStart < end
                && r.GuestId != null && r.Status != ReservationStatus.Cancelled)
            .Select(r => new { r.GuestId, r.ReservationStart })
            .ToListAsync();

        // A "new" customer is one whose first reservation in this outlet falls within the date range
        var firstVisits = await _db.Reservations
            .Where(r => r.OutletId == outletId && r.GuestId != null && r.Status != ReservationStatus.Cancelled)
            .GroupBy(r => r.GuestId)
            .Select(g => new { GuestId = g.Key, FirstVisit = g.Min(r => (DateTimeOffset?)r.ReservationStart) })
            .ToListAsync();

        var firstVisitLookup = firstVisits.Where(f => f.GuestId.HasValue && f.FirstVisit.HasValue).ToDictionary(f => (Guid)f.GuestId!, f => f.FirstVisit!.Value);

        var grouped = reservations
            .GroupBy(r => new { r.ReservationStart.Year, r.ReservationStart.Month })
            .Select(g =>
            {
                var monthStart = new DateTimeOffset(new DateTime(g.Key.Year, g.Key.Month, 1), TimeSpan.Zero);
                var monthEnd = monthStart.AddMonths(1);
                var uniqueGuests = g.Where(r => r.GuestId.HasValue).Select(r => r.GuestId!.Value).Distinct().ToList();
                var newGuests = uniqueGuests.Count(gId => firstVisitLookup.TryGetValue(gId, out var fv) && fv >= monthStart && fv < monthEnd);
                return new
                {
                    year = g.Key.Year,
                    month = g.Key.Month,
                    label = $"{g.Key.Year}-{g.Key.Month:D2}",
                    totalGuests = uniqueGuests.Count,
                    newGuests,
                    returningGuests = uniqueGuests.Count - newGuests,
                    totalReservations = g.Count(),
                };
            })
            .OrderBy(g => g.year).ThenBy(g => g.month)
            .ToList();

        return Ok(grouped);
    }

    // ── CSV Export ──
    [HttpGet("export")]
    public async Task<IActionResult> ExportReport(
        [FromQuery] string reportType,
        [FromQuery] Guid? outletId,
        [FromQuery] string from,
        [FromQuery] string to,
        [FromQuery] string? vipStatus,
        [FromQuery] string? sortBy,
        [FromQuery] int limit = 500)
    {
        if (!DateOnly.TryParse(from, out var fromDate) || !DateOnly.TryParse(to, out var toDate))
            return BadRequest(new { message = "Invalid date range" });

        var start = new DateTimeOffset(fromDate.ToDateTime(TimeOnly.MinValue), TimeSpan.Zero).AddHours(-2);
        var end = new DateTimeOffset(toDate.AddDays(1).ToDateTime(TimeOnly.MinValue), TimeSpan.Zero).AddHours(-2);

        var csv = new System.Text.StringBuilder();
        csv.Append('\uFEFF'); // UTF-8 BOM for Arabic support

        switch (reportType)
        {
            case "all-customers":
                csv.AppendLine("Name,Phone,Email,VIP Status,Visits,No Shows,Cancellations,Lifetime Spend (EGP),Average Spend (EGP),Last Visit,Created");
                var customers = await _db.Guests
                    .OrderByDescending(g => g.LifetimeSpend ?? 0)
                    .Take(limit)
                    .ToListAsync();
                foreach (var c in customers)
                {
                    var avg = c.VisitCount > 0 && c.LifetimeSpend.HasValue ? Math.Round(c.LifetimeSpend.Value / c.VisitCount, 2) : 0m;
                    csv.AppendLine($"\"{c.Name}\",\"{c.Phone}\",\"{c.Email}\",{c.VipStatus},{c.VisitCount},{c.NoShowCount},{c.CancellationCount},{c.LifetimeSpend ?? 0},{avg},{c.LastVisitAt?.ToString("yyyy-MM-dd") ?? ""},\"{c.CreatedAt:yyyy-MM-dd}\"");
                }
                break;

            case "top-spenders":
                csv.AppendLine("Name,Phone,VIP Status,Total Spent (EGP),Visits,Lifetime Spend (EGP)");
                if (!outletId.HasValue) return BadRequest(new { message = "outletId required" });
                var spenders = await _db.Reservations
                    .Where(r => r.OutletId == outletId.Value && r.ReservationStart >= start && r.ReservationStart < end
                        && r.GuestId != null && r.Status == ReservationStatus.Completed && r.AmountSpent.HasValue)
                    .GroupBy(r => r.GuestId)
                    .Select(g => new { GuestId = g.Key, TotalSpent = g.Sum(r => r.AmountSpent!.Value), Visits = g.Count() })
                    .OrderByDescending(g => g.TotalSpent)
                    .Take(limit)
                    .ToListAsync();
                var spenderIds = spenders.Where(s => s.GuestId.HasValue).Select(s => s.GuestId!.Value).ToList();
                var spenderGuests = await _db.Guests.Where(g => spenderIds.Contains(g.Id)).ToDictionaryAsync(g => g.Id);
                foreach (var s in spenders)
                {
                    spenderGuests.TryGetValue(s.GuestId!.Value, out var sg);
                    csv.AppendLine($"\"{sg?.Name ?? "Unknown"}\",\"{sg?.Phone}\",{sg?.VipStatus},{s.TotalSpent},{s.Visits},{sg?.LifetimeSpend ?? 0}");
                }
                break;

            case "reservations":
                csv.AppendLine("Date,Time,Guest,Phone,Party Size,Status,Source,Type,Code,Amount Spent (EGP)");
                if (!outletId.HasValue) return BadRequest(new { message = "outletId required" });
                var resList = await _db.Reservations
                    .Include(r => r.Guest)
                    .Where(r => r.OutletId == outletId.Value && r.ReservationStart >= start && r.ReservationStart < end)
                    .OrderBy(r => r.ReservationStart)
                    .Take(limit)
                    .ToListAsync();
                foreach (var r in resList)
                {
                    var cairoTime = r.ReservationStart.ToOffset(TimeSpan.FromHours(2));
                    csv.AppendLine($"{cairoTime:yyyy-MM-dd},{cairoTime:HH:mm},\"{r.Guest?.Name ?? "Walk-in"}\",\"{r.Guest?.Phone}\",{r.PartySize},{r.Status},{r.Source},{r.Type},{r.ConfirmationCode},{r.AmountSpent ?? 0}");
                }
                break;

            default:
                return BadRequest(new { message = $"Unknown report type: {reportType}" });
        }

        var bytes = System.Text.Encoding.UTF8.GetBytes(csv.ToString());
        return File(bytes, "text/csv", $"reserva-{reportType}-{from}-to-{to}.csv");
    }

    // ── Pre-Shift Report ──
    [HttpGet("pre-shift")]
    public async Task<IActionResult> GetPreShiftReport(
        [FromQuery] Guid outletId,
        [FromQuery] string date,
        [FromQuery] string shift = "dinner")
    {
        if (!DateOnly.TryParse(date, out var targetDate))
            return BadRequest(new { message = "Invalid date" });

        var report = await _preShiftReportService.GenerateAsync(outletId, targetDate, shift);
        return Ok(report);
    }
}
