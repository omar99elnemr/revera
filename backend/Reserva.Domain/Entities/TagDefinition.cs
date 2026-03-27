using Reserva.Domain.Common;

namespace Reserva.Domain.Entities;

public class TagDefinition : BaseEntity
{
    public string Name { get; set; } = string.Empty;
    public string Color { get; set; } = "#EA580C";
    public string Scope { get; set; } = "Guest"; // Guest, Reservation
    public bool IsActive { get; set; } = true;
}
