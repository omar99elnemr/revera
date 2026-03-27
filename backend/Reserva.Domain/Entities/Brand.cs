using Reserva.Domain.Common;

namespace Reserva.Domain.Entities;

public class Brand : BaseEntity
{
    public Guid CompanyId { get; set; }
    public string Name { get; set; } = string.Empty;
    public string PrimaryColor { get; set; } = "#1E40AF";
    public string? SecondaryColor { get; set; }
    public string? LogoUrl { get; set; }
    public string? FontFamily { get; set; }

    public Company Company { get; set; } = null!;
    public ICollection<Outlet> Outlets { get; set; } = new List<Outlet>();
}
