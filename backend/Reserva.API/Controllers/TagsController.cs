using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Reserva.Domain.Entities;
using Reserva.Infrastructure.Persistence;

namespace Reserva.API.Controllers;

[ApiController]
[Route("api/tags")]
[Authorize(Policy = "ManagerUp")]
public class TagsController : ControllerBase
{
    private readonly ReservaDbContext _db;
    public TagsController(ReservaDbContext db) => _db = db;

    [HttpGet]
    public async Task<IActionResult> GetAll([FromQuery] string? scope)
    {
        var query = _db.TagDefinitions.AsQueryable();
        if (!string.IsNullOrWhiteSpace(scope))
            query = query.Where(t => t.Scope == scope);

        var tags = await query.OrderBy(t => t.Name).Select(t => new
        {
            t.Id, t.Name, t.Color, t.Scope, t.IsActive,
        }).ToListAsync();
        return Ok(tags);
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] TagRequest req)
    {
        var tag = new TagDefinition
        {
            Id = Guid.NewGuid(),
            Name = req.Name.Trim(),
            Color = req.Color ?? "#EA580C",
            Scope = req.Scope ?? "Guest",
            IsActive = true,
        };
        _db.TagDefinitions.Add(tag);
        await _db.SaveChangesAsync();
        return Ok(new { tag.Id, tag.Name, tag.Color, tag.Scope, tag.IsActive });
    }

    [HttpPut("{id:guid}")]
    public async Task<IActionResult> Update(Guid id, [FromBody] TagRequest req)
    {
        var tag = await _db.TagDefinitions.FindAsync(id);
        if (tag == null) return NotFound();
        tag.Name = req.Name.Trim();
        if (req.Color != null) tag.Color = req.Color;
        if (req.Scope != null) tag.Scope = req.Scope;
        await _db.SaveChangesAsync();
        return Ok(new { tag.Id, tag.Name, tag.Color, tag.Scope, tag.IsActive });
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id)
    {
        var tag = await _db.TagDefinitions.FindAsync(id);
        if (tag == null) return NotFound();
        _db.TagDefinitions.Remove(tag);
        await _db.SaveChangesAsync();
        return NoContent();
    }

    // ── Assign/Remove tags from Guests ──

    [HttpPost("guest/{guestId:guid}")]
    public async Task<IActionResult> AssignGuestTags(Guid guestId, [FromBody] TagAssignRequest req)
    {
        var guest = await _db.Guests.FindAsync(guestId);
        if (guest == null) return NotFound();

        var currentUser = Guid.TryParse(User.FindFirst("sub")?.Value, out var uid) ? uid : Guid.Empty;

        foreach (var tagId in req.TagIds)
        {
            var tagDef = await _db.TagDefinitions.FindAsync(tagId);
            if (tagDef == null || tagDef.Scope != "Guest") continue;

            var exists = await _db.GuestTags.AnyAsync(gt => gt.GuestId == guestId && gt.TagDefinitionId == tagId);
            if (exists) continue;

            _db.GuestTags.Add(new GuestTag
            {
                GuestId = guestId,
                Tag = tagDef.Name,
                TagDefinitionId = tagId,
                CreatedBy = currentUser,
            });
        }
        await _db.SaveChangesAsync();
        return Ok();
    }

    [HttpDelete("guest/{guestId:guid}/{tagId:guid}")]
    public async Task<IActionResult> RemoveGuestTag(Guid guestId, Guid tagId)
    {
        var gt = await _db.GuestTags.FirstOrDefaultAsync(t => t.GuestId == guestId && t.TagDefinitionId == tagId);
        if (gt == null) return NotFound();
        _db.GuestTags.Remove(gt);
        await _db.SaveChangesAsync();
        return NoContent();
    }

    [HttpGet("guest/{guestId:guid}")]
    public async Task<IActionResult> GetGuestTags(Guid guestId)
    {
        var tags = await _db.GuestTags
            .Where(gt => gt.GuestId == guestId)
            .Select(gt => new {
                gt.Id, gt.Tag,
                TagDefinitionId = gt.TagDefinitionId,
                Color = gt.TagDefinition != null ? gt.TagDefinition.Color : "#6b7280",
            })
            .ToListAsync();
        return Ok(tags);
    }

    // ── Assign/Remove tags from Reservations ──

    [HttpPost("reservation/{reservationId:guid}")]
    public async Task<IActionResult> AssignReservationTags(Guid reservationId, [FromBody] TagAssignRequest req)
    {
        var reservation = await _db.Reservations.FindAsync(reservationId);
        if (reservation == null) return NotFound();

        var currentUser = Guid.TryParse(User.FindFirst("sub")?.Value, out var uid) ? uid : Guid.Empty;

        foreach (var tagId in req.TagIds)
        {
            var tagDef = await _db.TagDefinitions.FindAsync(tagId);
            if (tagDef == null || tagDef.Scope != "Reservation") continue;

            var exists = await _db.ReservationTags.AnyAsync(rt => rt.ReservationId == reservationId && rt.TagDefinitionId == tagId);
            if (exists) continue;

            _db.ReservationTags.Add(new ReservationTag
            {
                ReservationId = reservationId,
                TagDefinitionId = tagId,
                CreatedBy = currentUser,
            });
        }
        await _db.SaveChangesAsync();
        return Ok();
    }

    [HttpDelete("reservation/{reservationId:guid}/{tagId:guid}")]
    public async Task<IActionResult> RemoveReservationTag(Guid reservationId, Guid tagId)
    {
        var rt = await _db.ReservationTags.FirstOrDefaultAsync(t => t.ReservationId == reservationId && t.TagDefinitionId == tagId);
        if (rt == null) return NotFound();
        _db.ReservationTags.Remove(rt);
        await _db.SaveChangesAsync();
        return NoContent();
    }

    [HttpGet("reservation/{reservationId:guid}")]
    public async Task<IActionResult> GetReservationTags(Guid reservationId)
    {
        var tags = await _db.ReservationTags
            .Where(rt => rt.ReservationId == reservationId)
            .Include(rt => rt.TagDefinition)
            .Select(rt => new {
                rt.Id,
                rt.TagDefinitionId,
                Name = rt.TagDefinition.Name,
                Color = rt.TagDefinition.Color,
            })
            .ToListAsync();
        return Ok(tags);
    }
}

public class TagAssignRequest
{
    public List<Guid> TagIds { get; set; } = new();
}

public class TagRequest
{
    public string Name { get; set; } = string.Empty;
    public string? Color { get; set; }
    public string? Scope { get; set; }
}
