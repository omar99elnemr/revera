namespace Reserva.Application.DTOs.Users;

public class UserDto
{
    public Guid Id { get; set; }
    public string Username { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public bool IsActive { get; set; }
    public DateTimeOffset? LastLoginAt { get; set; }
    public DateTimeOffset CreatedAt { get; set; }
    public List<UserRoleDto> Roles { get; set; } = new();
}

public class UserRoleDto
{
    public string RoleName { get; set; } = string.Empty;
    public Guid? BrandId { get; set; }
    public Guid? OutletId { get; set; }
}

public class CreateUserRequest
{
    public string Username { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string? Password { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Role { get; set; } = "Hostess";
    public Guid? BrandId { get; set; }
    public Guid? OutletId { get; set; }
    public List<Guid>? OutletIds { get; set; }
}

public class UpdateUserRequest
{
    public string Name { get; set; } = string.Empty;
    public bool IsActive { get; set; } = true;
    public string? NewPassword { get; set; }
    public string? Role { get; set; }
    public Guid? BrandId { get; set; }
    public Guid? OutletId { get; set; }
    public List<Guid>? OutletIds { get; set; }
}
