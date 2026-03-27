using Reserva.Domain.Common;

namespace Reserva.Domain.Entities;

public class GeneralConfig : BaseEntity
{
    public Guid? OutletId { get; set; }
    public string Key { get; set; } = string.Empty;
    public string Value { get; set; } = string.Empty;
    public string? Description { get; set; }

    public Outlet? Outlet { get; set; }
}
