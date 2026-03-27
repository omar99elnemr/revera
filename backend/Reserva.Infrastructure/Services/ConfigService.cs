using Microsoft.EntityFrameworkCore;
using Reserva.Application.Interfaces;
using Reserva.Infrastructure.Persistence;

namespace Reserva.Infrastructure.Services;

public class ConfigService : IConfigService
{
    private readonly ReservaDbContext _db;

    public ConfigService(ReservaDbContext db) => _db = db;

    public async Task<string?> GetValueAsync(string key, Guid? outletId = null)
    {
        // Try outlet-specific first, then global (null outletId)
        var entry = await _db.GeneralConfigs
            .FirstOrDefaultAsync(c => c.Key == key && c.OutletId == outletId);

        if (entry == null && outletId.HasValue)
        {
            entry = await _db.GeneralConfigs
                .FirstOrDefaultAsync(c => c.Key == key && c.OutletId == null);
        }

        return entry?.Value;
    }

    public async Task<int> GetIntAsync(string key, int defaultValue, Guid? outletId = null)
    {
        var val = await GetValueAsync(key, outletId);
        return int.TryParse(val, out var result) ? result : defaultValue;
    }

    public async Task<bool> GetBoolAsync(string key, bool defaultValue, Guid? outletId = null)
    {
        var val = await GetValueAsync(key, outletId);
        return val != null ? val.Equals("true", StringComparison.OrdinalIgnoreCase) : defaultValue;
    }
}
