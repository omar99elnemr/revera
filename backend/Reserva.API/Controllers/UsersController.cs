using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Reserva.Application.DTOs.Users;
using Reserva.Application.Interfaces;
using Reserva.Domain.Entities;
using Reserva.Infrastructure.Persistence;

namespace Reserva.API.Controllers;

[ApiController]
[Route("api/users")]
[Authorize(Policy = "AdminOnly")]
public class UsersController : ControllerBase
{
    private readonly ReservaDbContext _db;
    private readonly IConfigService _config;

    public UsersController(ReservaDbContext db, IConfigService config)
    {
        _db = db;
        _config = config;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll([FromQuery] string? search)
    {
        var query = _db.Users
            .Include(u => u.UserRoles)
                .ThenInclude(ur => ur.Role)
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(search))
        {
            var s = search.ToLower();
            query = query.Where(u =>
                u.Username.ToLower().Contains(s) ||
                u.Name.ToLower().Contains(s) ||
                u.Email.ToLower().Contains(s));
        }

        var users = await query
            .OrderByDescending(u => u.CreatedAt)
            .Select(u => new UserDto
            {
                Id = u.Id,
                Username = u.Username,
                Email = u.Email,
                Name = u.Name,
                IsActive = u.IsActive,
                LastLoginAt = u.LastLoginAt,
                CreatedAt = u.CreatedAt,
                Roles = u.UserRoles.Select(ur => new UserRoleDto
                {
                    RoleName = ur.Role.Name,
                    BrandId = ur.BrandId,
                    OutletId = ur.OutletId,
                }).ToList(),
            })
            .ToListAsync();

        return Ok(users);
    }

    [HttpGet("{id:guid}")]
    public async Task<IActionResult> GetById(Guid id)
    {
        var user = await _db.Users
            .Include(u => u.UserRoles)
                .ThenInclude(ur => ur.Role)
            .FirstOrDefaultAsync(u => u.Id == id);

        if (user == null) return NotFound();

        return Ok(new UserDto
        {
            Id = user.Id,
            Username = user.Username,
            Email = user.Email,
            Name = user.Name,
            IsActive = user.IsActive,
            LastLoginAt = user.LastLoginAt,
            CreatedAt = user.CreatedAt,
            Roles = user.UserRoles.Select(ur => new UserRoleDto
            {
                RoleName = ur.Role.Name,
                BrandId = ur.BrandId,
                OutletId = ur.OutletId,
            }).ToList(),
        });
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateUserRequest request)
    {
        var usernameExists = await _db.Users.AnyAsync(u => u.Username == request.Username.ToLower());
        if (usernameExists) return Conflict(new { message = "A user with this username already exists" });

        var emailExists = await _db.Users.AnyAsync(u => u.Email == request.Email.ToLower());
        if (emailExists) return Conflict(new { message = "A user with this email already exists" });

        var role = await _db.Roles.FirstOrDefaultAsync(r => r.Name == request.Role);
        if (role == null) return BadRequest(new { message = $"Role '{request.Role}' not found" });

        // Use provided password, or fall back to default_password config, or hardcoded fallback
        var password = request.Password;
        if (string.IsNullOrWhiteSpace(password))
        {
            password = await _config.GetValueAsync("default_password") ?? "Reserva@123";
        }

        var user = new User
        {
            Username = request.Username.ToLower().Trim(),
            Email = request.Email.ToLower().Trim(),
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(password),
            Name = request.Name.Trim(),
            IsActive = true,
        };

        _db.Users.Add(user);

        // Support multiple outlets via OutletIds, fallback to single OutletId
        var outletIds = request.OutletIds?.Count > 0 ? request.OutletIds : 
            (request.OutletId.HasValue ? new List<Guid> { request.OutletId.Value } : new List<Guid>());

        if (outletIds.Count > 0)
        {
            foreach (var oid in outletIds)
            {
                _db.Set<UserRole>().Add(new UserRole
                {
                    UserId = user.Id,
                    RoleId = role.Id,
                    BrandId = request.BrandId,
                    OutletId = oid,
                });
            }
        }
        else
        {
            _db.Set<UserRole>().Add(new UserRole
            {
                UserId = user.Id,
                RoleId = role.Id,
                BrandId = request.BrandId,
                OutletId = null,
            });
        }

        await _db.SaveChangesAsync();
        return CreatedAtAction(nameof(GetById), new { id = user.Id }, new { id = user.Id });
    }

    [HttpPut("{id:guid}")]
    public async Task<IActionResult> Update(Guid id, [FromBody] UpdateUserRequest request)
    {
        var user = await _db.Users
            .Include(u => u.UserRoles)
            .FirstOrDefaultAsync(u => u.Id == id);

        if (user == null) return NotFound();

        user.Name = request.Name.Trim();
        user.IsActive = request.IsActive;

        if (!string.IsNullOrEmpty(request.NewPassword))
        {
            user.PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.NewPassword);
        }

        if (!string.IsNullOrEmpty(request.Role))
        {
            var role = await _db.Roles.FirstOrDefaultAsync(r => r.Name == request.Role);
            if (role == null) return BadRequest(new { message = $"Role '{request.Role}' not found" });

            // Remove existing roles and add new ones
            _db.Set<UserRole>().RemoveRange(user.UserRoles);

            var outletIds = request.OutletIds?.Count > 0 ? request.OutletIds :
                (request.OutletId.HasValue ? new List<Guid> { request.OutletId.Value } : new List<Guid>());

            if (outletIds.Count > 0)
            {
                foreach (var oid in outletIds)
                {
                    _db.Set<UserRole>().Add(new UserRole
                    {
                        UserId = user.Id,
                        RoleId = role.Id,
                        BrandId = request.BrandId,
                        OutletId = oid,
                    });
                }
            }
            else
            {
                _db.Set<UserRole>().Add(new UserRole
                {
                    UserId = user.Id,
                    RoleId = role.Id,
                    BrandId = request.BrandId,
                    OutletId = null,
                });
            }
        }

        await _db.SaveChangesAsync();
        return NoContent();
    }

    [HttpPost("reset-password/{id:guid}")]
    public async Task<IActionResult> ResetPassword(Guid id)
    {
        var user = await _db.Users.FindAsync(id);
        if (user == null) return NotFound();

        var defaultPassword = await _config.GetValueAsync("default_password") ?? "Reserva@123";
        user.PasswordHash = BCrypt.Net.BCrypt.HashPassword(defaultPassword);
        await _db.SaveChangesAsync();

        return Ok(new { message = "Password has been reset to the default password" });
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Deactivate(Guid id)
    {
        var user = await _db.Users.FindAsync(id);
        if (user == null) return NotFound();

        user.IsActive = false;
        await _db.SaveChangesAsync();
        return NoContent();
    }
}
