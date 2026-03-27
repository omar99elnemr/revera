using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Reserva.Domain.Entities;
using Reserva.Domain.Enums;
using Reserva.Infrastructure.Persistence;

namespace Reserva.API.Controllers;

[ApiController]
[Route("api/blackout-dates")]
[Authorize(Policy = "ManagerUp")]
public class BlackoutDatesController : ControllerBase
{
    private readonly ReservaDbContext _db;
    public BlackoutDatesController(ReservaDbContext db) => _db = db;

    [HttpGet]
    public async Task<IActionResult> GetAll([FromQuery] Guid outletId)
    {
        var dates = await _db.BlackoutDates
            .Where(b => b.OutletId == outletId)
            .OrderBy(b => b.Date)
            .Select(b => new
            {
                b.Id,
                b.OutletId,
                Date = b.Date.ToString("yyyy-MM-dd"),
                b.Reason,
                BlockType = b.BlockType.ToString(),
            })
            .ToListAsync();
        return Ok(dates);
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateBlackoutRequest req)
    {
        var exists = await _db.BlackoutDates.AnyAsync(b =>
            b.OutletId == req.OutletId && b.Date == DateOnly.Parse(req.Date));
        if (exists) return Conflict(new { message = "This date is already blocked" });

        var entry = new BlackoutDate
        {
            Id = Guid.NewGuid(),
            OutletId = req.OutletId,
            Date = DateOnly.Parse(req.Date),
            Reason = req.Reason,
            BlockType = Enum.TryParse<BlockType>(req.BlockType, out var bt) ? bt : BlockType.Full,
        };
        _db.BlackoutDates.Add(entry);
        await _db.SaveChangesAsync();
        return Ok(new { entry.Id });
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id)
    {
        var entry = await _db.BlackoutDates.FindAsync(id);
        if (entry == null) return NotFound();
        _db.BlackoutDates.Remove(entry);
        await _db.SaveChangesAsync();
        return NoContent();
    }
}

public class CreateBlackoutRequest
{
    public Guid OutletId { get; set; }
    public string Date { get; set; } = string.Empty;
    public string? Reason { get; set; }
    public string? BlockType { get; set; }
}
