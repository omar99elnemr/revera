using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Reserva.Application.DTOs.Waitlist;
using Reserva.Domain.Entities;
using Reserva.Domain.Enums;
using Reserva.Infrastructure.Persistence;

namespace Reserva.API.Controllers;

[ApiController]
[Route("api/waitlist")]
[Authorize(Policy = "HostessUp")]
public class WaitlistController : ControllerBase
{
    private readonly ReservaDbContext _db;

    public WaitlistController(ReservaDbContext db)
    {
        _db = db;
    }

    [HttpGet]
    public async Task<IActionResult> GetByOutlet([FromQuery] Guid outletId)
    {
        var entries = await _db.WaitlistEntries
            .Include(w => w.Guest)
            .Where(w => w.OutletId == outletId && (w.Status == WaitlistStatus.Waiting || w.Status == WaitlistStatus.Notified))
            .OrderBy(w => w.CreatedAt)
            .Select(w => new WaitlistDto
            {
                Id = w.Id,
                OutletId = w.OutletId,
                GuestId = w.GuestId,
                GuestName = w.Guest != null ? w.Guest.Name : w.GuestName,
                GuestPhone = w.Guest != null ? w.Guest.Phone : w.GuestPhone,
                PartySize = w.PartySize,
                ArrivalTime = w.ArrivalTime,
                Status = w.Status.ToString(),
                EstimatedWaitMin = w.EstimatedWaitMin,
                NotifiedAt = w.NotifiedAt,
                Notes = w.Notes,
            })
            .ToListAsync();

        return Ok(entries);
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateWaitlistRequest request)
    {
        var entry = new WaitlistEntry
        {
            OutletId = request.OutletId,
            GuestId = request.GuestId,
            GuestName = request.GuestName,
            GuestPhone = request.GuestPhone,
            PartySize = request.PartySize,
            ArrivalTime = DateTimeOffset.UtcNow,
            Notes = request.Notes,
            Status = WaitlistStatus.Waiting,
        };

        _db.WaitlistEntries.Add(entry);
        await _db.SaveChangesAsync();
        return Created($"/api/waitlist/{entry.Id}", new { id = entry.Id });
    }

    [HttpPatch("{id:guid}/notify")]
    public async Task<IActionResult> Notify(Guid id)
    {
        var entry = await _db.WaitlistEntries.FindAsync(id);
        if (entry == null) return NotFound();

        entry.Status = WaitlistStatus.Notified;
        entry.NotifiedAt = DateTimeOffset.UtcNow;
        entry.ResponseDeadline = DateTimeOffset.UtcNow.AddMinutes(10);

        await _db.SaveChangesAsync();
        return Ok(new { id = entry.Id, status = "Notified" });
    }

    [HttpPatch("{id:guid}/seat")]
    public async Task<IActionResult> Seat(Guid id)
    {
        var entry = await _db.WaitlistEntries.FindAsync(id);
        if (entry == null) return NotFound();

        entry.Status = WaitlistStatus.Seated;
        await _db.SaveChangesAsync();
        return Ok(new { id = entry.Id, status = "Seated" });
    }

    [HttpPatch("{id:guid}/cancel")]
    public async Task<IActionResult> Cancel(Guid id)
    {
        var entry = await _db.WaitlistEntries.FindAsync(id);
        if (entry == null) return NotFound();

        entry.Status = WaitlistStatus.Cancelled;
        await _db.SaveChangesAsync();
        return Ok(new { id = entry.Id, status = "Cancelled" });
    }
}
