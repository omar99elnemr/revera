using Reserva.Domain.Common;

namespace Reserva.Domain.Entities;

public class Role : BaseEntity
{
    public string Name { get; set; } = string.Empty;
    public string? Description { get; set; }
    public bool IsSystem { get; set; } = false;

    /// <summary>
    /// JSON-serialized list of permission keys, e.g. ["reservations.view","reservations.create"]
    /// </summary>
    public string Permissions { get; set; } = "[]";

    public ICollection<UserRole> UserRoles { get; set; } = new List<UserRole>();
}
