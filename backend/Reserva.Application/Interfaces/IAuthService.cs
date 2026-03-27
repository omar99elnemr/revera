using Reserva.Application.DTOs.Auth;

namespace Reserva.Application.Interfaces;

public interface IAuthService
{
    Task<AuthResponse?> LoginAsync(LoginRequest request);
    Task<AuthResponse?> RefreshAsync(string refreshToken);
    Task LogoutAsync(Guid userId, string refreshToken);
}
