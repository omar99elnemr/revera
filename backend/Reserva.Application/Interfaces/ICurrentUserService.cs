namespace Reserva.Application.Interfaces;

public interface ICurrentUserService
{
    Guid? UserId { get; }
    string? Role { get; }
    IEnumerable<Guid> OutletIds { get; }
    Guid? BrandId { get; }
    bool IsInRole(string role);
}
