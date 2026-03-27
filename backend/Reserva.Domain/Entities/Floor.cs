using Reserva.Domain.Common;

namespace Reserva.Domain.Entities;

public class Floor : BaseEntity
{
    public Guid OutletId { get; set; }
    public string Name { get; set; } = string.Empty;
    public int SortOrder { get; set; }
    public string? BackgroundImageUrl { get; set; }
    public int CanvasWidth { get; set; } = 1200;
    public int CanvasHeight { get; set; } = 800;

    public Outlet Outlet { get; set; } = null!;
    public ICollection<Table> Tables { get; set; } = new List<Table>();
    public ICollection<Landmark> Landmarks { get; set; } = new List<Landmark>();
}
