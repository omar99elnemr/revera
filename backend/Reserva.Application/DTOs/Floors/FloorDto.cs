namespace Reserva.Application.DTOs.Floors;

public class FloorDto
{
    public Guid Id { get; set; }
    public Guid OutletId { get; set; }
    public string Name { get; set; } = string.Empty;
    public int SortOrder { get; set; }
    public string? BackgroundImageUrl { get; set; }
    public int CanvasWidth { get; set; }
    public int CanvasHeight { get; set; }
}

public class CreateFloorRequest
{
    public Guid OutletId { get; set; }
    public string Name { get; set; } = string.Empty;
    public int SortOrder { get; set; }
    public int CanvasWidth { get; set; } = 1200;
    public int CanvasHeight { get; set; } = 800;
}

public class UpdateFloorRequest
{
    public string? Name { get; set; }
    public int? SortOrder { get; set; }
    public int? CanvasWidth { get; set; }
    public int? CanvasHeight { get; set; }
}
