using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Reserva.Application.DTOs.Floors;
using Reserva.Application.DTOs.Tables;
using Reserva.Domain.Entities;
using Reserva.Infrastructure.Persistence;

namespace Reserva.API.Controllers;

[ApiController]
[Route("api/floors")]
[Authorize(Policy = "HostessUp")]
public class FloorsController : ControllerBase
{
    private readonly ReservaDbContext _db;

    public FloorsController(ReservaDbContext db)
    {
        _db = db;
    }

    [HttpGet]
    public async Task<IActionResult> GetByOutlet([FromQuery] Guid outletId)
    {
        var floors = await _db.Floors
            .Where(f => f.OutletId == outletId)
            .OrderBy(f => f.SortOrder)
            .Select(f => new FloorDto
            {
                Id = f.Id,
                OutletId = f.OutletId,
                Name = f.Name,
                SortOrder = f.SortOrder,
                BackgroundImageUrl = f.BackgroundImageUrl,
                CanvasWidth = f.CanvasWidth,
                CanvasHeight = f.CanvasHeight,
            })
            .ToListAsync();

        return Ok(floors);
    }

    [HttpGet("{id:guid}")]
    public async Task<IActionResult> GetById(Guid id)
    {
        var floor = await _db.Floors
            .Include(f => f.Tables)
            .FirstOrDefaultAsync(f => f.Id == id);

        if (floor == null) return NotFound();

        return Ok(new
        {
            floor = new FloorDto
            {
                Id = floor.Id,
                OutletId = floor.OutletId,
                Name = floor.Name,
                SortOrder = floor.SortOrder,
                BackgroundImageUrl = floor.BackgroundImageUrl,
                CanvasWidth = floor.CanvasWidth,
                CanvasHeight = floor.CanvasHeight,
            },
            tables = floor.Tables.Select(t => new TableDto
            {
                Id = t.Id,
                FloorId = t.FloorId,
                OutletId = t.OutletId,
                TableNumber = t.TableNumber,
                Capacity = t.Capacity,
                MinCapacity = t.MinCapacity,
                Shape = t.Shape.ToString(),
                PosX = t.PosX,
                PosY = t.PosY,
                Rotation = t.Rotation,
                IsCombinable = t.IsCombinable,
                IsActive = t.IsActive,
                TurnoverOverrideMin = t.TurnoverOverrideMin,
                Status = t.Status.ToString(),
            }).ToList(),
        });
    }

    [HttpPost]
    [Authorize(Policy = "OutletManagerUp")]
    public async Task<IActionResult> Create([FromBody] CreateFloorRequest request)
    {
        var floor = new Floor
        {
            OutletId = request.OutletId,
            Name = request.Name,
            SortOrder = request.SortOrder,
            CanvasWidth = request.CanvasWidth,
            CanvasHeight = request.CanvasHeight,
        };

        _db.Floors.Add(floor);
        await _db.SaveChangesAsync();
        return CreatedAtAction(nameof(GetById), new { id = floor.Id }, new { id = floor.Id });
    }

    [HttpPut("{id:guid}")]
    [Authorize(Policy = "OutletManagerUp")]
    public async Task<IActionResult> Update(Guid id, [FromBody] UpdateFloorRequest request)
    {
        var floor = await _db.Floors.FindAsync(id);
        if (floor == null) return NotFound();

        if (!string.IsNullOrWhiteSpace(request.Name)) floor.Name = request.Name.Trim();
        if (request.SortOrder.HasValue) floor.SortOrder = request.SortOrder.Value;
        if (request.CanvasWidth.HasValue) floor.CanvasWidth = request.CanvasWidth.Value;
        if (request.CanvasHeight.HasValue) floor.CanvasHeight = request.CanvasHeight.Value;

        await _db.SaveChangesAsync();
        return NoContent();
    }

    [HttpDelete("{id:guid}")]
    [Authorize(Policy = "OutletManagerUp")]
    public async Task<IActionResult> Delete(Guid id)
    {
        var floor = await _db.Floors.FindAsync(id);
        if (floor == null) return NotFound();

        _db.Floors.Remove(floor);
        await _db.SaveChangesAsync();
        return NoContent();
    }
}
