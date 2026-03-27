using Reserva.Domain.Common;
using Reserva.Domain.Enums;

namespace Reserva.Domain.Entities;

public class Landmark : BaseEntity
{
    public Guid FloorId { get; set; }
    public LandmarkType Type { get; set; }
    public string? Label { get; set; }
    public double PosX { get; set; }
    public double PosY { get; set; }
    public double Width { get; set; } = 80;
    public double Height { get; set; } = 80;
    public double Rotation { get; set; }
    public string? Color { get; set; }

    public Floor Floor { get; set; } = null!;
}
