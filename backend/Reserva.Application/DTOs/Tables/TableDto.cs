namespace Reserva.Application.DTOs.Tables;

public class TableDto
{
    public Guid Id { get; set; }
    public Guid FloorId { get; set; }
    public Guid OutletId { get; set; }
    public string TableNumber { get; set; } = string.Empty;
    public int Capacity { get; set; }
    public int MinCapacity { get; set; }
    public string Shape { get; set; } = "Rectangle";
    public double PosX { get; set; }
    public double PosY { get; set; }
    public double Rotation { get; set; }
    public bool IsCombinable { get; set; }
    public bool IsActive { get; set; }
    public int? TurnoverOverrideMin { get; set; }
    public string Status { get; set; } = "Available";
}

public class CreateTableRequest
{
    public Guid FloorId { get; set; }
    public Guid OutletId { get; set; }
    public string TableNumber { get; set; } = string.Empty;
    public int Capacity { get; set; }
    public int MinCapacity { get; set; } = 1;
    public string Shape { get; set; } = "Rectangle";
    public double PosX { get; set; }
    public double PosY { get; set; }
    public double Rotation { get; set; }
    public bool IsCombinable { get; set; }
    public int? TurnoverOverrideMin { get; set; }
}

public class UpdateTableRequest
{
    public string TableNumber { get; set; } = string.Empty;
    public int Capacity { get; set; }
    public int MinCapacity { get; set; }
    public string Shape { get; set; } = "Rectangle";
    public double PosX { get; set; }
    public double PosY { get; set; }
    public double Rotation { get; set; }
    public bool IsCombinable { get; set; }
    public bool IsActive { get; set; }
    public int? TurnoverOverrideMin { get; set; }
}

public class UpdateTablePositionRequest
{
    public double PosX { get; set; }
    public double PosY { get; set; }
    public double Rotation { get; set; }
}
