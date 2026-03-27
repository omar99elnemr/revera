using System.Security.Claims;
using Reserva.Application.Interfaces;

namespace Reserva.API.Services;

public class CurrentUserService : ICurrentUserService
{
    private readonly IHttpContextAccessor _httpContextAccessor;

    public CurrentUserService(IHttpContextAccessor httpContextAccessor)
    {
        _httpContextAccessor = httpContextAccessor;
    }

    public Guid? UserId
    {
        get
        {
            var sub = _httpContextAccessor.HttpContext?.User?.FindFirstValue("sub");
            return sub != null ? Guid.Parse(sub) : null;
        }
    }

    public string? Role =>
        _httpContextAccessor.HttpContext?.User?.FindFirstValue("role");

    public IEnumerable<Guid> OutletIds =>
        _httpContextAccessor.HttpContext?.User?.FindAll("outlet")
            .Select(c => Guid.Parse(c.Value)) ?? Enumerable.Empty<Guid>();

    public Guid? BrandId
    {
        get
        {
            var brand = _httpContextAccessor.HttpContext?.User?.FindFirstValue("brand");
            return brand != null ? Guid.Parse(brand) : null;
        }
    }

    public bool IsInRole(string role) =>
        string.Equals(Role, role, StringComparison.OrdinalIgnoreCase);
}
