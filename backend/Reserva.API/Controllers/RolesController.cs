using System.Text.Json;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Reserva.Domain.Entities;
using Reserva.Infrastructure.Persistence;

namespace Reserva.API.Controllers;

[ApiController]
[Route("api/roles")]
[Authorize(Policy = "AdminOnly")]
public class RolesController : ControllerBase
{
    private readonly ReservaDbContext _db;
    public RolesController(ReservaDbContext db) => _db = db;

    /// <summary>All available permission keys grouped by category.</summary>
    public static readonly Dictionary<string, PermissionGroup> AllPermissions = new()
    {
        ["Dashboard"] = new("Dashboard", new[]
        {
            new PermissionDef("dashboard.view", "View Dashboard"),
        }),
        ["Reservations"] = new("Reservations", new[]
        {
            new PermissionDef("reservations.view", "View Reservations"),
            new PermissionDef("reservations.create", "Create Reservations"),
            new PermissionDef("reservations.edit", "Edit Reservations"),
            new PermissionDef("reservations.cancel", "Cancel Reservations"),
            new PermissionDef("reservations.assign_table", "Assign Tables"),
            new PermissionDef("reservations.change_status", "Change Status (seat, check-in, no-show)"),
        }),
        ["Guests"] = new("Guests", new[]
        {
            new PermissionDef("guests.view", "View Guests"),
            new PermissionDef("guests.create", "Create Guests"),
            new PermissionDef("guests.edit", "Edit Guests"),
            new PermissionDef("guests.delete", "Delete Guests"),
            new PermissionDef("guests.view_history", "View Guest History"),
            new PermissionDef("guests.manage_tags", "Manage Guest Tags"),
        }),
        ["Tables & Floor Plan"] = new("Tables & Floor Plan", new[]
        {
            new PermissionDef("tables.view", "View Tables"),
            new PermissionDef("tables.edit", "Edit Tables"),
            new PermissionDef("tables.manage_blocks", "Manage Table Blocks"),
            new PermissionDef("floor_plan.view", "View Floor Plan"),
            new PermissionDef("floor_plan.edit", "Edit Floor Plan"),
        }),
        ["Waitlist"] = new("Waitlist", new[]
        {
            new PermissionDef("waitlist.view", "View Waitlist"),
            new PermissionDef("waitlist.manage", "Manage Waitlist"),
        }),
        ["Reports"] = new("Reports", new[]
        {
            new PermissionDef("reports.view", "View Reports"),
            new PermissionDef("reports.export", "Export Reports"),
        }),
        ["Settings"] = new("Settings", new[]
        {
            new PermissionDef("settings.outlets", "Manage Outlets"),
            new PermissionDef("settings.users", "Manage Users"),
            new PermissionDef("settings.roles", "Manage Roles & Permissions"),
            new PermissionDef("settings.shifts", "Manage Shifts"),
            new PermissionDef("settings.tags", "Manage Tags"),
            new PermissionDef("settings.autotags", "Manage Auto-Tags"),
            new PermissionDef("settings.blackout_dates", "Manage Blackout Dates"),
            new PermissionDef("settings.templates", "Manage Notification Templates"),
            new PermissionDef("settings.config", "Manage Configuration"),
            new PermissionDef("settings.audit_log", "View Audit Log"),
        }),
    };

    [HttpGet("permissions")]
    public IActionResult GetPermissions()
    {
        return Ok(AllPermissions);
    }

    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var roles = await _db.Roles
            .OrderBy(r => r.IsSystem ? 0 : 1)
            .ThenBy(r => r.Name)
            .Select(r => new RoleDto
            {
                Id = r.Id,
                Name = r.Name,
                Description = r.Description,
                IsSystem = r.IsSystem,
                Permissions = r.Permissions,
                UserCount = r.UserRoles.Select(ur => ur.UserId).Distinct().Count(),
            })
            .ToListAsync();
        return Ok(roles);
    }

    [HttpGet("{id:guid}")]
    public async Task<IActionResult> GetById(Guid id)
    {
        var role = await _db.Roles
            .Where(r => r.Id == id)
            .Select(r => new RoleDto
            {
                Id = r.Id,
                Name = r.Name,
                Description = r.Description,
                IsSystem = r.IsSystem,
                Permissions = r.Permissions,
                UserCount = r.UserRoles.Select(ur => ur.UserId).Distinct().Count(),
            })
            .FirstOrDefaultAsync();
        if (role == null) return NotFound();
        return Ok(role);
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateRoleRequest req)
    {
        if (string.IsNullOrWhiteSpace(req.Name))
            return BadRequest(new { message = "Role name is required" });

        if (await _db.Roles.AnyAsync(r => r.Name == req.Name.Trim()))
            return Conflict(new { message = $"A role named '{req.Name}' already exists" });

        var role = new Role
        {
            Name = req.Name.Trim(),
            Description = req.Description?.Trim(),
            IsSystem = false,
            Permissions = JsonSerializer.Serialize(req.Permissions ?? Array.Empty<string>()),
        };

        _db.Roles.Add(role);
        await _db.SaveChangesAsync();
        return CreatedAtAction(nameof(GetById), new { id = role.Id }, new { id = role.Id, name = role.Name });
    }

    [HttpPut("{id:guid}")]
    public async Task<IActionResult> Update(Guid id, [FromBody] UpdateRoleRequest req)
    {
        var role = await _db.Roles.FindAsync(id);
        if (role == null) return NotFound();

        // System roles: allow editing description and permissions, but not the name
        if (role.IsSystem && !string.IsNullOrWhiteSpace(req.Name) && req.Name.Trim() != role.Name)
        {
            return BadRequest(new { message = "Cannot rename a system role" });
        }

        if (!role.IsSystem && !string.IsNullOrWhiteSpace(req.Name))
        {
            var nameExists = await _db.Roles.AnyAsync(r => r.Name == req.Name.Trim() && r.Id != id);
            if (nameExists) return Conflict(new { message = $"A role named '{req.Name}' already exists" });
            role.Name = req.Name.Trim();
        }

        if (req.Description != null)
            role.Description = req.Description.Trim();

        if (req.Permissions != null)
            role.Permissions = JsonSerializer.Serialize(req.Permissions);

        await _db.SaveChangesAsync();
        return Ok(new { role.Id, role.Name, role.Permissions });
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id)
    {
        var role = await _db.Roles.Include(r => r.UserRoles).FirstOrDefaultAsync(r => r.Id == id);
        if (role == null) return NotFound();

        if (role.IsSystem)
            return BadRequest(new { message = "Cannot delete a system role" });

        if (role.UserRoles.Any())
            return BadRequest(new { message = $"Cannot delete role '{role.Name}' — it is assigned to {role.UserRoles.Count} user(s). Reassign them first." });

        _db.Roles.Remove(role);
        await _db.SaveChangesAsync();
        return NoContent();
    }
}

public class RoleDto
{
    public Guid Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string? Description { get; set; }
    public bool IsSystem { get; set; }
    public string Permissions { get; set; } = "[]";
    public int UserCount { get; set; }
}

public class CreateRoleRequest
{
    public string Name { get; set; } = string.Empty;
    public string? Description { get; set; }
    public string[]? Permissions { get; set; }
}

public class UpdateRoleRequest
{
    public string? Name { get; set; }
    public string? Description { get; set; }
    public string[]? Permissions { get; set; }
}

public record PermissionDef(string Key, string Label);
public record PermissionGroup(string Group, PermissionDef[] Permissions);
