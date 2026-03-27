using Reserva.Domain.Common;

namespace Reserva.Domain.Entities;

public class Company : BaseEntity
{
    public string Name { get; set; } = string.Empty;
    public string? LogoUrl { get; set; }
    public string Timezone { get; set; } = "Africa/Cairo";
    public bool IsActive { get; set; } = true;

    public ICollection<Brand> Brands { get; set; } = new List<Brand>();
}
