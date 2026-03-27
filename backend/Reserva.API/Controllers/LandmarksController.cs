using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Reserva.Domain.Entities;
using Reserva.Domain.Enums;
using Reserva.Infrastructure.Persistence;

namespace Reserva.API.Controllers;

[ApiController]
[Route("api/landmarks")]
[Authorize(Policy = "HostessUp")]
public class LandmarksController : ControllerBase
{
    private readonly ReservaDbContext _db;
    public LandmarksController(ReservaDbContext db) => _db = db;

    [HttpGet]
    public async Task<IActionResult> GetByFloor([FromQuery] Guid floorId)
    {
        var landmarks = await _db.Landmarks
            .Where(l => l.FloorId == floorId)
            .OrderBy(l => l.CreatedAt)
            .Select(l => new
            {
                l.Id, l.FloorId,
                Type = l.Type.ToString(),
                l.Label, l.PosX, l.PosY, l.Width, l.Height, l.Rotation, l.Color,
            })
            .ToListAsync();
        return Ok(landmarks);
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateLandmarkRequest req)
    {
        var landmark = new Landmark
        {
            Id = Guid.NewGuid(),
            FloorId = req.FloorId,
            Type = Enum.Parse<LandmarkType>(req.Type),
            Label = req.Label,
            PosX = req.PosX,
            PosY = req.PosY,
            Width = req.Width,
            Height = req.Height,
            Rotation = req.Rotation,
            Color = req.Color,
        };
        _db.Landmarks.Add(landmark);
        await _db.SaveChangesAsync();
        return Ok(new { landmark.Id, Type = landmark.Type.ToString(), landmark.Label, landmark.PosX, landmark.PosY, landmark.Width, landmark.Height, landmark.Rotation, landmark.Color, landmark.FloorId });
    }

    [HttpPut("{id:guid}")]
    public async Task<IActionResult> Update(Guid id, [FromBody] UpdateLandmarkRequest req)
    {
        var landmark = await _db.Landmarks.FindAsync(id);
        if (landmark == null) return NotFound();

        if (req.Label != null) landmark.Label = req.Label;
        if (req.PosX.HasValue) landmark.PosX = req.PosX.Value;
        if (req.PosY.HasValue) landmark.PosY = req.PosY.Value;
        if (req.Width.HasValue) landmark.Width = req.Width.Value;
        if (req.Height.HasValue) landmark.Height = req.Height.Value;
        if (req.Rotation.HasValue) landmark.Rotation = req.Rotation.Value;
        if (req.Color != null) landmark.Color = req.Color;

        await _db.SaveChangesAsync();
        return Ok(new { landmark.Id, Type = landmark.Type.ToString(), landmark.Label, landmark.PosX, landmark.PosY, landmark.Width, landmark.Height, landmark.Rotation, landmark.Color });
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id)
    {
        var landmark = await _db.Landmarks.FindAsync(id);
        if (landmark == null) return NotFound();
        _db.Landmarks.Remove(landmark);
        await _db.SaveChangesAsync();
        return NoContent();
    }
}

public class CreateLandmarkRequest
{
    public Guid FloorId { get; set; }
    public string Type { get; set; } = "Label";
    public string? Label { get; set; }
    public double PosX { get; set; }
    public double PosY { get; set; }
    public double Width { get; set; } = 80;
    public double Height { get; set; } = 80;
    public double Rotation { get; set; }
    public string? Color { get; set; }
}

public class UpdateLandmarkRequest
{
    public string? Label { get; set; }
    public double? PosX { get; set; }
    public double? PosY { get; set; }
    public double? Width { get; set; }
    public double? Height { get; set; }
    public double? Rotation { get; set; }
    public string? Color { get; set; }
}
