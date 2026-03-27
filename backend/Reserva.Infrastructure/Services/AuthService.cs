using System.Security.Cryptography;
using System.Text;
using Microsoft.EntityFrameworkCore;
using Reserva.Application.DTOs.Auth;
using Reserva.Application.Interfaces;
using Reserva.Domain.Entities;
using Reserva.Infrastructure.Persistence;

namespace Reserva.Infrastructure.Services;

public class AuthService : IAuthService
{
    private readonly ReservaDbContext _db;
    private readonly ITokenService _tokenService;

    public AuthService(ReservaDbContext db, ITokenService tokenService)
    {
        _db = db;
        _tokenService = tokenService;
    }

    public async Task<AuthResponse?> LoginAsync(LoginRequest request)
    {
        var user = await _db.Users
            .Include(u => u.UserRoles)
            .FirstOrDefaultAsync(u => u.Username == request.Username.ToLower() && u.IsActive);

        if (user == null || !BCrypt.Net.BCrypt.Verify(request.Password, user.PasswordHash))
            return null;

        var roleEntities = await _db.Roles.ToListAsync();
        var userRoles = user.UserRoles.ToList();

        var accessToken = _tokenService.GenerateAccessToken(user, userRoles, roleEntities);
        var refreshTokenStr = _tokenService.GenerateRefreshToken();

        var refreshToken = new RefreshToken
        {
            UserId = user.Id,
            TokenHash = HashToken(refreshTokenStr),
            ExpiresAt = DateTimeOffset.UtcNow.AddDays(7),
        };

        _db.RefreshTokens.Add(refreshToken);

        user.LastLoginAt = DateTimeOffset.UtcNow;
        await _db.SaveChangesAsync();

        var primaryRole = userRoles.FirstOrDefault();
        var roleName = primaryRole != null
            ? roleEntities.FirstOrDefault(r => r.Id == primaryRole.RoleId)?.Name ?? ""
            : "";

        return new AuthResponse
        {
            AccessToken = accessToken,
            RefreshToken = refreshTokenStr,
            ExpiresAt = DateTime.UtcNow.AddMinutes(15),
            User = new UserInfo
            {
                Id = user.Id,
                Username = user.Username,
                Email = user.Email,
                Name = user.Name,
                Role = roleName,
                OutletIds = userRoles.Where(ur => ur.OutletId.HasValue).Select(ur => ur.OutletId!.Value).ToList(),
                BrandId = userRoles.FirstOrDefault(ur => ur.BrandId.HasValue)?.BrandId,
            }
        };
    }

    public async Task<AuthResponse?> RefreshAsync(string refreshToken)
    {
        var tokenHash = HashToken(refreshToken);
        var storedToken = await _db.RefreshTokens
            .Include(rt => rt.User)
                .ThenInclude(u => u.UserRoles)
            .FirstOrDefaultAsync(rt => rt.TokenHash == tokenHash);

        if (storedToken == null || !storedToken.IsActive || !storedToken.User.IsActive)
            return null;

        // Revoke the old token
        storedToken.RevokedAt = DateTimeOffset.UtcNow;

        // Generate new tokens
        var roleEntities = await _db.Roles.ToListAsync();
        var userRoles = storedToken.User.UserRoles.ToList();

        var newAccessToken = _tokenService.GenerateAccessToken(storedToken.User, userRoles, roleEntities);
        var newRefreshTokenStr = _tokenService.GenerateRefreshToken();

        var newRefreshToken = new RefreshToken
        {
            UserId = storedToken.UserId,
            TokenHash = HashToken(newRefreshTokenStr),
            ExpiresAt = DateTimeOffset.UtcNow.AddDays(7),
        };

        _db.RefreshTokens.Add(newRefreshToken);
        await _db.SaveChangesAsync();

        var primaryRole = userRoles.FirstOrDefault();
        var roleName = primaryRole != null
            ? roleEntities.FirstOrDefault(r => r.Id == primaryRole.RoleId)?.Name ?? ""
            : "";

        return new AuthResponse
        {
            AccessToken = newAccessToken,
            RefreshToken = newRefreshTokenStr,
            ExpiresAt = DateTime.UtcNow.AddMinutes(15),
            User = new UserInfo
            {
                Id = storedToken.User.Id,
                Username = storedToken.User.Username,
                Email = storedToken.User.Email,
                Name = storedToken.User.Name,
                Role = roleName,
                OutletIds = userRoles.Where(ur => ur.OutletId.HasValue).Select(ur => ur.OutletId!.Value).ToList(),
                BrandId = userRoles.FirstOrDefault(ur => ur.BrandId.HasValue)?.BrandId,
            }
        };
    }

    public async Task LogoutAsync(Guid userId, string refreshToken)
    {
        var tokenHash = HashToken(refreshToken);
        var storedToken = await _db.RefreshTokens
            .FirstOrDefaultAsync(rt => rt.TokenHash == tokenHash && rt.UserId == userId);

        if (storedToken != null)
        {
            storedToken.RevokedAt = DateTimeOffset.UtcNow;
            await _db.SaveChangesAsync();
        }
    }

    private static string HashToken(string token)
    {
        var bytes = SHA256.HashData(Encoding.UTF8.GetBytes(token));
        return Convert.ToBase64String(bytes);
    }
}
