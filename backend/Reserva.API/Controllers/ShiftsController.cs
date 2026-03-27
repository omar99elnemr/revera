using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Reserva.Domain.Entities;
using Reserva.Infrastructure.Persistence;

namespace Reserva.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class ShiftsController : ControllerBase
{
    private readonly ReservaDbContext _db;

    public ShiftsController(ReservaDbContext db) => _db = db;

    [HttpGet]
    public async Task<IActionResult> GetByOutlet([FromQuery] Guid outletId)
    {
        var shifts = await _db.Shifts
            .Where(s => s.OutletId == outletId)
            .OrderBy(s => s.DayOfWeek)
            .ThenBy(s => s.SortOrder)
            .Select(s => new
            {
                s.Id, s.OutletId, s.Name, s.DayOfWeek,
                StartTime = s.StartTime.ToString("HH:mm"),
                EndTime = s.EndTime.ToString("HH:mm"),
                s.MaxCovers, s.MaxBookingsPerSlot, s.AllowOnlineBooking,
                s.WalkInPercentage, s.IsActive, s.SortOrder,
            })
            .ToListAsync();

        return Ok(shifts);
    }

    [HttpPost]
    [Authorize(Roles = "Admin,FBManager,OutletManager")]
    public async Task<IActionResult> Create([FromBody] ShiftDto dto)
    {
        var shift = new Shift
        {
            OutletId = dto.OutletId,
            Name = dto.Name,
            DayOfWeek = (DayOfWeek)dto.DayOfWeek,
            StartTime = TimeOnly.Parse(dto.StartTime),
            EndTime = TimeOnly.Parse(dto.EndTime),
            MaxCovers = dto.MaxCovers,
            MaxBookingsPerSlot = dto.MaxBookingsPerSlot,
            AllowOnlineBooking = dto.AllowOnlineBooking,
            WalkInPercentage = dto.WalkInPercentage,
            IsActive = dto.IsActive,
            SortOrder = dto.SortOrder,
        };

        _db.Shifts.Add(shift);
        await _db.SaveChangesAsync();

        return Ok(new { shift.Id });
    }

    [HttpPut("{id}")]
    [Authorize(Roles = "Admin,FBManager,OutletManager")]
    public async Task<IActionResult> Update(Guid id, [FromBody] ShiftDto dto)
    {
        var shift = await _db.Shifts.FindAsync(id);
        if (shift == null) return NotFound();

        shift.Name = dto.Name;
        shift.DayOfWeek = (DayOfWeek)dto.DayOfWeek;
        shift.StartTime = TimeOnly.Parse(dto.StartTime);
        shift.EndTime = TimeOnly.Parse(dto.EndTime);
        shift.MaxCovers = dto.MaxCovers;
        shift.MaxBookingsPerSlot = dto.MaxBookingsPerSlot;
        shift.AllowOnlineBooking = dto.AllowOnlineBooking;
        shift.WalkInPercentage = dto.WalkInPercentage;
        shift.IsActive = dto.IsActive;
        shift.SortOrder = dto.SortOrder;

        await _db.SaveChangesAsync();
        return Ok();
    }

    [HttpDelete("{id}")]
    [Authorize(Roles = "Admin,FBManager,OutletManager")]
    public async Task<IActionResult> Delete(Guid id)
    {
        var shift = await _db.Shifts.FindAsync(id);
        if (shift == null) return NotFound();

        _db.Shifts.Remove(shift);
        await _db.SaveChangesAsync();
        return NoContent();
    }
}

public class ShiftDto
{
    public Guid OutletId { get; set; }
    public string Name { get; set; } = string.Empty;
    public int DayOfWeek { get; set; }
    public string StartTime { get; set; } = string.Empty;
    public string EndTime { get; set; } = string.Empty;
    public int? MaxCovers { get; set; }
    public int? MaxBookingsPerSlot { get; set; }
    public bool AllowOnlineBooking { get; set; } = true;
    public int WalkInPercentage { get; set; }
    public bool IsActive { get; set; } = true;
    public int SortOrder { get; set; }
}
