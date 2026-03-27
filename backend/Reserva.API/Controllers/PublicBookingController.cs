using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Reserva.Application.Interfaces;
using Reserva.Domain.Entities;
using Reserva.Domain.Enums;
using Reserva.Infrastructure.Persistence;

namespace Reserva.API.Controllers;

[ApiController]
[Route("api/public")]
public class PublicBookingController : ControllerBase
{
    private readonly ReservaDbContext _db;
    private readonly IConfigService _config;
    public PublicBookingController(ReservaDbContext db, IConfigService config) { _db = db; _config = config; }

    [HttpGet("outlets")]
    public async Task<IActionResult> GetOutlets()
    {
        var outlets = await _db.Outlets
            .Where(o => o.IsActive)
            .OrderBy(o => o.Name)
            .Select(o => new
            {
                o.Id,
                o.Name,
                o.Slug,
                o.Description,
                o.CoverImageUrl,
                o.GalleryImages,
                o.Address,
                o.Phone,
                o.CuisineType,
                o.DressCode,
                OpenTime = o.OpenTime.ToString("HH:mm"),
                CloseTime = o.CloseTime.ToString("HH:mm"),
            })
            .ToListAsync();
        return Ok(outlets);
    }

    [HttpGet("outlets/{slug}")]
    public async Task<IActionResult> GetOutletBySlug(string slug)
    {
        var outlet = await _db.Outlets
            .Where(o => o.IsActive && (o.Slug == slug || o.Id.ToString() == slug))
            .Select(o => new
            {
                o.Id, o.Name, o.Slug, o.Description, o.CoverImageUrl,
                o.GalleryImages, o.Address, o.Phone, o.CuisineType, o.DressCode, o.Website,
                OpenTime = o.OpenTime.ToString("HH:mm"),
                CloseTime = o.CloseTime.ToString("HH:mm"),
                o.SlotDurationMin, o.MaxCoversPerSlot, o.AdvanceBookingDays,
            })
            .FirstOrDefaultAsync();

        if (outlet == null) return NotFound(new { message = "Outlet not found" });
        return Ok(outlet);
    }

    [HttpGet("availability")]
    public async Task<IActionResult> GetAvailability([FromQuery] Guid outletId, [FromQuery] string date)
    {
        if (!DateOnly.TryParse(date, out var day))
            return BadRequest(new { message = "Invalid date format" });

        var outlet = await _db.Outlets.FindAsync(outletId);
        if (outlet == null) return NotFound();

        // Enforce max_booking_days_ahead config
        var maxDaysAhead = await _config.GetIntAsync("max_booking_days_ahead", outlet.AdvanceBookingDays, outletId);
        var today = DateOnly.FromDateTime(DateTime.UtcNow.AddHours(2)); // Cairo
        if (day > today.AddDays(maxDaysAhead))
            return Ok(Array.Empty<object>());

        // Check blackout dates
        var isBlackedOut = await _db.BlackoutDates.AnyAsync(b => b.OutletId == outletId && b.Date == day);
        if (isBlackedOut)
            return Ok(Array.Empty<object>());

        // Check for per-day override hours
        var dowInt = (int)day.DayOfWeek;
        var dayOverride = await _db.Set<OutletHours>()
            .FirstOrDefaultAsync(oh => oh.OutletId == outletId && oh.DayOfWeek == dowInt);

        if (dayOverride?.IsClosed == true)
            return Ok(Array.Empty<object>());

        var openTime = dayOverride?.OpenTime ?? outlet.OpenTime;
        var closeTime = dayOverride?.CloseTime ?? outlet.CloseTime;

        var tz = TimeZoneInfo.FindSystemTimeZoneById(outlet.Timezone);
        var dayStart = new DateTimeOffset(day.ToDateTime(openTime), tz.BaseUtcOffset).ToUniversalTime();
        var dayEnd = new DateTimeOffset(day.ToDateTime(closeTime), tz.BaseUtcOffset).ToUniversalTime();

        // Fetch all reservations for the day in one query
        var dayReservations = await _db.Reservations
            .Where(r => r.OutletId == outletId
                && r.ReservationStart >= dayStart && r.ReservationStart < dayEnd
                && r.Status != ReservationStatus.Cancelled && r.Status != ReservationStatus.NoShow)
            .Select(r => new { r.ReservationStart, r.PartySize })
            .ToListAsync();

        var slots = new List<object>();
        var current = openTime;

        while (current < closeTime)
        {
            var slotStart = new DateTimeOffset(day.ToDateTime(current), tz.BaseUtcOffset).ToUniversalTime();
            var slotEnd = slotStart.AddMinutes(outlet.SlotDurationMin);

            var bookedCovers = dayReservations
                .Where(r => r.ReservationStart >= slotStart && r.ReservationStart < slotEnd)
                .Sum(r => r.PartySize);

            var availableCovers = outlet.MaxCoversPerSlot - bookedCovers;

            slots.Add(new
            {
                Time = current.ToString("HH:mm"),
                AvailableCovers = Math.Max(0, availableCovers),
                IsAvailable = availableCovers > 0,
            });

            current = current.AddMinutes(outlet.SlotDurationMin);
        }

        return Ok(slots);
    }

    [HttpGet("floor-plans")]
    public async Task<IActionResult> GetFloorPlans([FromQuery] Guid outletId, [FromQuery] string date, [FromQuery] string time)
    {
        var outlet = await _db.Outlets.FindAsync(outletId);
        if (outlet == null) return NotFound();

        if (!DateOnly.TryParse(date, out var day) || !TimeOnly.TryParse(time, out var parsedTime))
            return BadRequest(new { message = "Invalid date/time" });

        var tz = TimeZoneInfo.FindSystemTimeZoneById(outlet.Timezone);
        var slotStart = new DateTimeOffset(day.ToDateTime(parsedTime), tz.BaseUtcOffset).ToUniversalTime();
        var slotEnd = slotStart.AddMinutes(outlet.SlotDurationMin > 0 ? outlet.SlotDurationMin : 90);

        // Get booked table IDs for this time slot
        var bookedTableIds = await _db.Reservations
            .Where(r => r.OutletId == outletId
                && r.ReservationStart < slotEnd && r.ReservationEnd > slotStart
                && r.Status != ReservationStatus.Cancelled && r.Status != ReservationStatus.NoShow)
            .SelectMany(r => r.ReservationTables.Select(rt => rt.TableId))
            .Distinct()
            .ToListAsync();

        var floors = await _db.Floors
            .Where(f => f.OutletId == outletId)
            .OrderBy(f => f.SortOrder)
            .Select(f => new
            {
                f.Id,
                f.Name,
                f.CanvasWidth,
                f.CanvasHeight,
                Tables = _db.Tables
                    .Where(t => t.FloorId == f.Id && t.IsActive)
                    .Select(t => new
                    {
                        t.Id,
                        Label = t.TableNumber,
                        t.Capacity,
                        MinCapacity = t.MinCapacity,
                        Shape = t.Shape.ToString(),
                        t.PosX,
                        t.PosY,
                        t.Rotation,
                        IsAvailable = !bookedTableIds.Contains(t.Id),
                    })
                    .ToList(),
            })
            .ToListAsync();

        return Ok(floors);
    }

    [HttpPost("reserve")]
    public async Task<IActionResult> CreateReservation([FromBody] PublicReservationRequest req)
    {
        var outlet = await _db.Outlets.FindAsync(req.OutletId);
        if (outlet == null) return BadRequest(new { message = "Invalid outlet" });

        // Enforce max_party_size config
        var maxParty = await _config.GetIntAsync("max_party_size", 12, req.OutletId);
        if (req.PartySize > maxParty)
            return BadRequest(new { message = $"Maximum party size for online booking is {maxParty}" });

        // Enforce require_phone_for_booking config
        var requirePhone = await _config.GetBoolAsync("require_phone_for_booking", true, req.OutletId);
        if (requirePhone && string.IsNullOrWhiteSpace(req.Phone))
            return BadRequest(new { message = "Phone number is required for booking" });

        // Find or create guest
        Guest? guest = null;
        if (!string.IsNullOrWhiteSpace(req.Phone))
            guest = await _db.Guests.FirstOrDefaultAsync(g => g.Phone == req.Phone);

        if (guest == null)
        {
            guest = new Guest
            {
                Id = Guid.NewGuid(),
                Name = req.GuestName.Trim(),
                Phone = req.Phone?.Trim(),
                Email = req.Email?.Trim(),
            };
            _db.Guests.Add(guest);
        }

        var tz = TimeZoneInfo.FindSystemTimeZoneById(outlet.Timezone);
        if (!DateOnly.TryParse(req.Date, out var day) || !TimeOnly.TryParse(req.Time, out var time))
            return BadRequest(new { message = "Invalid date/time" });

        var start = new DateTimeOffset(day.ToDateTime(time), tz.BaseUtcOffset).ToUniversalTime();
        var turnover = await _db.TurnoverMatrices
            .Where(t => t.OutletId == outlet.Id && t.MinPartySize <= req.PartySize && t.MaxPartySize >= req.PartySize)
            .Select(t => t.DurationMin)
            .FirstOrDefaultAsync();
        if (turnover == 0) turnover = 90;

        var reservation = new Reservation
        {
            Id = Guid.NewGuid(),
            GuestId = guest.Id,
            OutletId = outlet.Id,
            PartySize = req.PartySize,
            ReservationStart = start,
            ReservationEnd = start.AddMinutes(turnover),
            Status = outlet.AutoConfirmOnline ? ReservationStatus.Confirmed : ReservationStatus.Requested,
            Source = ReservationSource.Online,
            Type = Enum.TryParse<ReservationType>(req.Type, out var rt) ? rt : ReservationType.DineIn,
            SpecialRequests = req.SpecialRequests,
            ConfirmationCode = GenerateCode(),
        };

        _db.Reservations.Add(reservation);

        // Assign table if selected
        if (req.TableId.HasValue)
        {
            var table = await _db.Tables.FindAsync(req.TableId.Value);
            if (table != null && table.OutletId == outlet.Id)
            {
                _db.Set<ReservationTable>().Add(new ReservationTable
                {
                    ReservationId = reservation.Id,
                    TableId = table.Id,
                });
            }
        }

        _db.ReservationStatusLogs.Add(new ReservationStatusLog
        {
            Id = Guid.NewGuid(),
            ReservationId = reservation.Id,
            FromStatus = reservation.Status,
            ToStatus = reservation.Status,
            Reason = "Online booking",
        });

        await _db.SaveChangesAsync();

        return Ok(new
        {
            reservation.Id,
            reservation.ConfirmationCode,
            Status = reservation.Status.ToString(),
            reservation.ReservationStart,
            reservation.ReservationEnd,
            reservation.PartySize,
            GuestName = guest.Name,
            QrData = reservation.ConfirmationCode,
        });
    }

    private static string GenerateCode()
    {
        const string chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
        var rng = new Random();
        return new string(Enumerable.Range(0, 6).Select(_ => chars[rng.Next(chars.Length)]).ToArray());
    }
}

public class PublicReservationRequest
{
    public Guid OutletId { get; set; }
    public string GuestName { get; set; } = string.Empty;
    public string? Phone { get; set; }
    public string? Email { get; set; }
    public string Date { get; set; } = string.Empty;
    public string Time { get; set; } = string.Empty;
    public int PartySize { get; set; }
    public string? Type { get; set; }
    public string? SpecialRequests { get; set; }
    public Guid? TableId { get; set; }
}
