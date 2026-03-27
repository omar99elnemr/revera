using Reserva.Domain.Entities;

namespace Reserva.Application.Interfaces;

public interface ITokenService
{
    string GenerateAccessToken(User user, IEnumerable<UserRole> roles, IEnumerable<Role> roleEntities);
    string GenerateRefreshToken();
    Guid? ValidateRefreshToken(string token);
}
