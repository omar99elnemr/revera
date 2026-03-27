using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Reserva.Application.DTOs.Tables;
using Reserva.Application.Interfaces;
using Reserva.Domain.Entities;
using Reserva.Domain.Enums;
using Reserva.Infrastructure.Persistence;

namespace Reserva.API.Controllers;

[ApiController]
[Route("api/tables")]
[Authorize(Policy = "HostessUp")]
public class TablesController : ControllerBase
{
    private readonly ReservaDbContext _db;
    private readonly ITableAssignmentService _assignmentService;

    public TablesController(ReservaDbContext db, ITableAssignmentService assignmentService)
    {
        _db = db;
        _assignmentService = assignmentService;
    }

    [HttpGet]
    public async Task<IActionResult> GetByOutlet([FromQuery] Guid outletId)
    {
        var tables = await _db.Tables
            .Where(t => t.OutletId == outletId)
            .OrderBy(t => t.TableNumber)
            .Select(t => new TableDto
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
            })
            .ToListAsync();

        return Ok(tables);
    }

    [HttpGet("{id:guid}")]
    public async Task<IActionResult> GetById(Guid id)
    {
        var t = await _db.Tables.FindAsync(id);
        if (t == null) return NotFound();

        return Ok(new TableDto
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
        });
    }

    [HttpPost]
    [Authorize(Policy = "OutletManagerUp")]
    public async Task<IActionResult> Create([FromBody] CreateTableRequest request)
    {
        var table = new Table
        {
            FloorId = request.FloorId,
            OutletId = request.OutletId,
            TableNumber = request.TableNumber,
            Capacity = request.Capacity,
            MinCapacity = request.MinCapacity,
            Shape = Enum.Parse<TableShape>(request.Shape, true),
            PosX = request.PosX,
            PosY = request.PosY,
            Rotation = request.Rotation,
            IsCombinable = request.IsCombinable,
            TurnoverOverrideMin = request.TurnoverOverrideMin,
        };

        _db.Tables.Add(table);
        await _db.SaveChangesAsync();
        return CreatedAtAction(nameof(GetById), new { id = table.Id }, new { id = table.Id });
    }

    [HttpPut("{id:guid}")]
    [Authorize(Policy = "OutletManagerUp")]
    public async Task<IActionResult> Update(Guid id, [FromBody] UpdateTableRequest request)
    {
        var table = await _db.Tables.FindAsync(id);
        if (table == null) return NotFound();

        table.TableNumber = request.TableNumber;
        table.Capacity = request.Capacity;
        table.MinCapacity = request.MinCapacity;
        table.Shape = Enum.Parse<TableShape>(request.Shape, true);
        table.PosX = request.PosX;
        table.PosY = request.PosY;
        table.Rotation = request.Rotation;
        table.IsCombinable = request.IsCombinable;
        table.IsActive = request.IsActive;
        table.TurnoverOverrideMin = request.TurnoverOverrideMin;

        await _db.SaveChangesAsync();
        return NoContent();
    }

    [HttpPatch("{id:guid}/position")]
    public async Task<IActionResult> UpdatePosition(Guid id, [FromBody] UpdateTablePositionRequest request)
    {
        var table = await _db.Tables.FindAsync(id);
        if (table == null) return NotFound();

        table.PosX = request.PosX;
        table.PosY = request.PosY;
        table.Rotation = request.Rotation;

        await _db.SaveChangesAsync();
        return NoContent();
    }

    [HttpDelete("{id:guid}")]
    [Authorize(Policy = "OutletManagerUp")]
    public async Task<IActionResult> Delete(Guid id)
    {
        var table = await _db.Tables.FindAsync(id);
        if (table == null) return NotFound();

        _db.Tables.Remove(table);
        await _db.SaveChangesAsync();
        return NoContent();
    }

    /// <summary>Get table suggestions based on fit-score algorithm</summary>
    [HttpGet("suggest")]
    public async Task<IActionResult> SuggestTables(
        [FromQuery] Guid outletId,
        [FromQuery] int partySize,
        [FromQuery] string start,
        [FromQuery] string end)
    {
        if (!DateTimeOffset.TryParse(start, out var startTime) || !DateTimeOffset.TryParse(end, out var endTime))
            return BadRequest(new { message = "Invalid start/end times" });

        var suggestions = await _assignmentService.SuggestTablesAsync(new TableAssignmentRequest
        {
            OutletId = outletId,
            PartySize = partySize,
            Start = startTime,
            End = endTime,
        });

        return Ok(suggestions);
    }
}
