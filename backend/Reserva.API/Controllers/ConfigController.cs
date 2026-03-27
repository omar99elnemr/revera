using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Reserva.Domain.Entities;
using Reserva.Infrastructure.Persistence;

namespace Reserva.API.Controllers;

[ApiController]
[Route("api/config")]
[Authorize(Policy = "ManagerUp")]
public class ConfigController : ControllerBase
{
    private readonly ReservaDbContext _db;
    public ConfigController(ReservaDbContext db) => _db = db;

    [HttpGet]
    public async Task<IActionResult> GetAll([FromQuery] Guid? outletId)
    {
        var configs = await _db.GeneralConfigs
            .Where(c => c.OutletId == outletId)
            .OrderBy(c => c.Key)
            .Select(c => new { c.Id, c.OutletId, c.Key, c.Value, c.Description })
            .ToListAsync();
        return Ok(configs);
    }

    [HttpPost]
    public async Task<IActionResult> Upsert([FromBody] ConfigUpsertRequest req)
    {
        var existing = await _db.GeneralConfigs
            .FirstOrDefaultAsync(c => c.OutletId == req.OutletId && c.Key == req.Key);

        if (existing != null)
        {
            existing.Value = req.Value;
            if (req.Description != null) existing.Description = req.Description;
        }
        else
        {
            _db.GeneralConfigs.Add(new GeneralConfig
            {
                Id = Guid.NewGuid(),
                OutletId = req.OutletId,
                Key = req.Key,
                Value = req.Value,
                Description = req.Description,
            });
        }
        await _db.SaveChangesAsync();
        return Ok(new { key = req.Key, value = req.Value });
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id)
    {
        var config = await _db.GeneralConfigs.FindAsync(id);
        if (config == null) return NotFound();
        _db.GeneralConfigs.Remove(config);
        await _db.SaveChangesAsync();
        return NoContent();
    }
}

public class ConfigUpsertRequest
{
    public Guid? OutletId { get; set; }
    public string Key { get; set; } = string.Empty;
    public string Value { get; set; } = string.Empty;
    public string? Description { get; set; }
}
