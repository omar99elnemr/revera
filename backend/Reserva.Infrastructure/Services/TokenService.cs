using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using Microsoft.Extensions.Configuration;
using Microsoft.IdentityModel.Tokens;
using Reserva.Application.Interfaces;
using Reserva.Domain.Entities;

namespace Reserva.Infrastructure.Services;

public class TokenService : ITokenService
{
    private readonly IConfiguration _configuration;

    public TokenService(IConfiguration configuration)
    {
        _configuration = configuration;
    }

    public string GenerateAccessToken(User user, IEnumerable<UserRole> userRoles, IEnumerable<Role> roleEntities)
    {
        var secretKey = _configuration["Jwt:SecretKey"]
            ?? throw new InvalidOperationException("JWT SecretKey not configured");
        var issuer = _configuration["Jwt:Issuer"] ?? "reserva.local";
        var audience = _configuration["Jwt:Audience"] ?? "reserva.local";
        var expiryMinutes = int.Parse(_configuration["Jwt:ExpiryMinutes"] ?? "15");

        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(secretKey));
        var credentials = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

        var primaryRole = userRoles.FirstOrDefault();
        var roleName = primaryRole != null
            ? roleEntities.FirstOrDefault(r => r.Id == primaryRole.RoleId)?.Name ?? "Hostess"
            : "Hostess";

        var outletIds = userRoles
            .Where(ur => ur.OutletId.HasValue)
            .Select(ur => ur.OutletId!.Value.ToString())
            .Distinct();

        var brandId = userRoles
            .FirstOrDefault(ur => ur.BrandId.HasValue)?.BrandId;

        var claims = new List<Claim>
        {
            new(JwtRegisteredClaimNames.Sub, user.Id.ToString()),
            new(JwtRegisteredClaimNames.Email, user.Email),
            new("name", user.Name),
            new("role", roleName),
            new(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString()),
        };

        foreach (var outletId in outletIds)
        {
            claims.Add(new Claim("outlet", outletId));
        }

        if (brandId.HasValue)
        {
            claims.Add(new Claim("brand", brandId.Value.ToString()));
        }

        var token = new JwtSecurityToken(
            issuer: issuer,
            audience: audience,
            claims: claims,
            expires: DateTime.UtcNow.AddMinutes(expiryMinutes),
            signingCredentials: credentials
        );

        return new JwtSecurityTokenHandler().WriteToken(token);
    }

    public string GenerateRefreshToken()
    {
        var randomBytes = new byte[64];
        using var rng = RandomNumberGenerator.Create();
        rng.GetBytes(randomBytes);
        return Convert.ToBase64String(randomBytes);
    }

    public Guid? ValidateRefreshToken(string token)
    {
        // Refresh tokens are validated against the database, not JWT
        // This method is a placeholder for any additional validation
        return null;
    }
}
