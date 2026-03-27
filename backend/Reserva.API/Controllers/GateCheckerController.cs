using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Reserva.Application.DTOs.Reservations;
using Reserva.Application.Interfaces;
using Reserva.Domain.Entities;
using Reserva.Domain.Enums;
using Reserva.Infrastructure.Persistence;

namespace Reserva.API.Controllers;

[ApiController]
[Route("api/gate-checker")]
[Authorize(Policy = "HostessUp")]
public class GateCheckerController : ControllerBase
{
    private readonly ReservaDbContext _db;
    private readonly ICurrentUserService _currentUser;

    public GateCheckerController(ReservaDbContext db, ICurrentUserService currentUser)
    {
        _db = db;
        _currentUser = currentUser;
    }

    [HttpGet("lookup")]
    public async Task<IActionResult> Lookup([FromQuery] string code)
    {
        if (string.IsNullOrWhiteSpace(code))
            return BadRequest(new { message = "Confirmation code is required" });

        var reservation = await _db.Reservations
            .Include(r => r.Guest)
            .Include(r => r.ReservationTables).ThenInclude(rt => rt.Table)
            .Include(r => r.StatusLogs)
            .FirstOrDefaultAsync(r => r.ConfirmationCode.ToLower() == code.Trim().ToLower());

        if (reservation == null)
            return NotFound(new { message = "No reservation found with this code" });

        return Ok(new
        {
            reservation.Id,
            GuestName = reservation.Guest?.Name,
            GuestPhone = reservation.Guest?.Phone,
            GuestVipStatus = reservation.Guest?.VipStatus.ToString(),
            reservation.PartySize,
            reservation.ReservationStart,
            reservation.ReservationEnd,
            Status = reservation.Status.ToString(),
            Source = reservation.Source.ToString(),
            reservation.ConfirmationCode,
            reservation.SpecialRequests,
            Tables = reservation.ReservationTables.Where(rt => rt.Table != null).Select(rt => new
            {
                rt.Table.Id,
                rt.Table.TableNumber,
                rt.Table.Capacity,
            }).ToList(),
            CanCheckIn = reservation.Status == ReservationStatus.Confirmed,
        });
    }

    [HttpPost("checkin/{id:guid}")]
    public async Task<IActionResult> CheckIn(Guid id)
    {
        var reservation = await _db.Reservations.FindAsync(id);
        if (reservation == null) return NotFound();

        if (reservation.Status != ReservationStatus.Confirmed)
            return BadRequest(new { message = $"Cannot check in: reservation is {reservation.Status}" });

        var oldStatus = reservation.Status;
        reservation.Status = ReservationStatus.Seated;

        _db.ReservationStatusLogs.Add(new ReservationStatusLog
        {
            Id = Guid.NewGuid(),
            ReservationId = reservation.Id,
            FromStatus = oldStatus,
            ToStatus = ReservationStatus.Seated,
            ChangedBy = _currentUser.UserId,
            Reason = "Gate check-in",
        });

        // Update guest stats
        if (reservation.GuestId.HasValue)
        {
            var guest = await _db.Guests.FindAsync(reservation.GuestId.Value);
            if (guest != null)
            {
                guest.VisitCount++;
                guest.LastVisitAt = DateTimeOffset.UtcNow;
            }
        }

        await _db.SaveChangesAsync();
        return Ok(new { id = reservation.Id, status = "Seated" });
    }
}
