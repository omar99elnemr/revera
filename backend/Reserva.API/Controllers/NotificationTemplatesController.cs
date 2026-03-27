using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Reserva.Domain.Entities;
using Reserva.Infrastructure.Persistence;

namespace Reserva.API.Controllers;

[ApiController]
[Route("api/notification-templates")]
[Authorize(Policy = "ManagerUp")]
public class NotificationTemplatesController : ControllerBase
{
    private readonly ReservaDbContext _db;
    public NotificationTemplatesController(ReservaDbContext db) => _db = db;

    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var templates = await _db.NotificationTemplates
            .OrderBy(t => t.TriggerEvent).ThenBy(t => t.Channel)
            .Select(t => new { t.Id, t.Name, t.Channel, t.Subject, t.Body, t.TriggerEvent, t.IsActive })
            .ToListAsync();
        return Ok(templates);
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] TemplateRequest req)
    {
        var tpl = new NotificationTemplate
        {
            Id = Guid.NewGuid(),
            Name = req.Name.Trim(),
            Channel = req.Channel ?? "Email",
            Subject = req.Subject ?? "",
            Body = req.Body ?? "",
            TriggerEvent = req.TriggerEvent ?? "",
            IsActive = true,
        };
        _db.NotificationTemplates.Add(tpl);
        await _db.SaveChangesAsync();
        return Ok(new { tpl.Id, tpl.Name, tpl.Channel, tpl.Subject, tpl.Body, tpl.TriggerEvent, tpl.IsActive });
    }

    [HttpPut("{id:guid}")]
    public async Task<IActionResult> Update(Guid id, [FromBody] TemplateRequest req)
    {
        var tpl = await _db.NotificationTemplates.FindAsync(id);
        if (tpl == null) return NotFound();
        tpl.Name = req.Name.Trim();
        if (req.Channel != null) tpl.Channel = req.Channel;
        if (req.Subject != null) tpl.Subject = req.Subject;
        if (req.Body != null) tpl.Body = req.Body;
        if (req.TriggerEvent != null) tpl.TriggerEvent = req.TriggerEvent;
        if (req.IsActive.HasValue) tpl.IsActive = req.IsActive.Value;
        await _db.SaveChangesAsync();
        return Ok(new { tpl.Id, tpl.Name, tpl.Channel, tpl.Subject, tpl.Body, tpl.TriggerEvent, tpl.IsActive });
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id)
    {
        var tpl = await _db.NotificationTemplates.FindAsync(id);
        if (tpl == null) return NotFound();
        _db.NotificationTemplates.Remove(tpl);
        await _db.SaveChangesAsync();
        return NoContent();
    }
}

public class TemplateRequest
{
    public string Name { get; set; } = string.Empty;
    public string? Channel { get; set; }
    public string? Subject { get; set; }
    public string? Body { get; set; }
    public string? TriggerEvent { get; set; }
    public bool? IsActive { get; set; }
}
