using Reserva.Domain.Common;

namespace Reserva.Domain.Entities;

public class GuestTag : BaseEntity
{
    public Guid GuestId { get; set; }
    public string Tag { get; set; } = string.Empty;
    public Guid? TagDefinitionId { get; set; }
    public Guid CreatedBy { get; set; }

    public Guest Guest { get; set; } = null!;
    public TagDefinition? TagDefinition { get; set; }
}
