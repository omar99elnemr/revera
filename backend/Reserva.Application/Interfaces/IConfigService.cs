namespace Reserva.Application.Interfaces;

public interface IConfigService
{
    Task<string?> GetValueAsync(string key, Guid? outletId = null);
    Task<int> GetIntAsync(string key, int defaultValue, Guid? outletId = null);
    Task<bool> GetBoolAsync(string key, bool defaultValue, Guid? outletId = null);
}
