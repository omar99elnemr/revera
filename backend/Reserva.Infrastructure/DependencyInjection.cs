using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Npgsql;
using Reserva.Application.Interfaces;
using Reserva.Infrastructure.Persistence;
using Reserva.Infrastructure.Services;

namespace Reserva.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(this IServiceCollection services, IConfiguration configuration)
    {
        var connectionString = configuration.GetConnectionString("DefaultConnection")!;
        var dataSourceBuilder = new NpgsqlDataSourceBuilder(connectionString);
        dataSourceBuilder.EnableDynamicJson();
        var dataSource = dataSourceBuilder.Build();

        services.AddDbContext<ReservaDbContext>(options =>
            options.UseNpgsql(
                dataSource,
                npgsql => npgsql.MigrationsAssembly(typeof(ReservaDbContext).Assembly.FullName)
            ));

        // Auth & Token
        services.AddScoped<ITokenService, TokenService>();
        services.AddScoped<IAuthService, AuthService>();

        // Pacing & Table Assignment
        services.AddScoped<IPacingService, PacingService>();
        services.AddScoped<ITableAssignmentService, TableAssignmentService>();

        // Notifications
        services.AddScoped<INotificationService, NotificationService>();

        // Guest Auto-Tagging
        services.AddScoped<IGuestAutoTagService, GuestAutoTagService>();

        // Pre-Shift Reports
        services.AddScoped<IPreShiftReportService, PreShiftReportService>();

        return services;
    }
}
