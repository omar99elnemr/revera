using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using Reserva.Domain.Entities;

namespace Reserva.Infrastructure.Persistence;

public static class DataSeeder
{
    public static async Task SeedAsync(IServiceProvider serviceProvider)
    {
        using var scope = serviceProvider.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<ReservaDbContext>();
        var logger = scope.ServiceProvider.GetRequiredService<ILogger<ReservaDbContext>>();

        await SeedRolesAsync(db, logger);
        await BackfillRolePermissionsAsync(db, logger);
        await SeedAdminUserAsync(db, logger);
        await SeedDefaultCompanyAsync(db, logger);
    }

    private static async Task SeedRolesAsync(ReservaDbContext db, ILogger logger)
    {
        if (await db.Roles.AnyAsync()) return;

        var roles = new[]
        {
            new Role { Id = Guid.Parse("a1b2c3d4-0001-0000-0000-000000000001"), Name = "Admin", IsSystem = true, Description = "Full system access", Permissions = "[\"*\"]" },
            new Role { Id = Guid.Parse("a1b2c3d4-0002-0000-0000-000000000002"), Name = "FBManager", IsSystem = true, Description = "F&B Manager — all outlets", Permissions = "[\"dashboard.view\",\"reservations.view\",\"reservations.create\",\"reservations.edit\",\"reservations.cancel\",\"reservations.assign_table\",\"reservations.change_status\",\"guests.view\",\"guests.create\",\"guests.edit\",\"guests.delete\",\"guests.view_history\",\"guests.manage_tags\",\"tables.view\",\"tables.edit\",\"tables.manage_blocks\",\"floor_plan.view\",\"floor_plan.edit\",\"waitlist.view\",\"waitlist.manage\",\"reports.view\",\"reports.export\",\"settings.outlets\",\"settings.shifts\",\"settings.tags\",\"settings.blackout_dates\",\"settings.templates\",\"settings.config\"]" },
            new Role { Id = Guid.Parse("a1b2c3d4-0003-0000-0000-000000000003"), Name = "OutletManager", IsSystem = true, Description = "Outlet Manager — assigned outlets", Permissions = "[\"dashboard.view\",\"reservations.view\",\"reservations.create\",\"reservations.edit\",\"reservations.cancel\",\"reservations.assign_table\",\"reservations.change_status\",\"guests.view\",\"guests.create\",\"guests.edit\",\"guests.view_history\",\"guests.manage_tags\",\"tables.view\",\"tables.edit\",\"tables.manage_blocks\",\"floor_plan.view\",\"floor_plan.edit\",\"waitlist.view\",\"waitlist.manage\",\"reports.view\",\"settings.shifts\",\"settings.tags\"]" },
            new Role { Id = Guid.Parse("a1b2c3d4-0004-0000-0000-000000000004"), Name = "Hostess", IsSystem = true, Description = "Front-desk staff", Permissions = "[\"dashboard.view\",\"reservations.view\",\"reservations.create\",\"reservations.edit\",\"reservations.assign_table\",\"reservations.change_status\",\"guests.view\",\"guests.create\",\"guests.edit\",\"guests.view_history\",\"tables.view\",\"floor_plan.view\",\"waitlist.view\",\"waitlist.manage\"]" },
            new Role { Id = Guid.Parse("a1b2c3d4-0005-0000-0000-000000000005"), Name = "GateChecker", IsSystem = true, Description = "Gate check-in only", Permissions = "[\"reservations.view\",\"reservations.change_status\",\"guests.view\"]" },
        };

        db.Roles.AddRange(roles);
        await db.SaveChangesAsync();
        logger.LogInformation("Seeded {Count} roles", roles.Length);
    }

    private static async Task BackfillRolePermissionsAsync(ReservaDbContext db, ILogger logger)
    {
        var defaultPerms = new Dictionary<string, (string Description, string Permissions)>
        {
            ["Admin"] = ("Full system access", "[\"*\"]"),
            ["FBManager"] = ("F&B Manager — all outlets", "[\"dashboard.view\",\"reservations.view\",\"reservations.create\",\"reservations.edit\",\"reservations.cancel\",\"reservations.assign_table\",\"reservations.change_status\",\"guests.view\",\"guests.create\",\"guests.edit\",\"guests.delete\",\"guests.view_history\",\"guests.manage_tags\",\"tables.view\",\"tables.edit\",\"tables.manage_blocks\",\"floor_plan.view\",\"floor_plan.edit\",\"waitlist.view\",\"waitlist.manage\",\"reports.view\",\"reports.export\",\"settings.outlets\",\"settings.shifts\",\"settings.tags\",\"settings.blackout_dates\",\"settings.templates\",\"settings.config\"]"),
            ["OutletManager"] = ("Outlet Manager — assigned outlets", "[\"dashboard.view\",\"reservations.view\",\"reservations.create\",\"reservations.edit\",\"reservations.cancel\",\"reservations.assign_table\",\"reservations.change_status\",\"guests.view\",\"guests.create\",\"guests.edit\",\"guests.view_history\",\"guests.manage_tags\",\"tables.view\",\"tables.edit\",\"tables.manage_blocks\",\"floor_plan.view\",\"floor_plan.edit\",\"waitlist.view\",\"waitlist.manage\",\"reports.view\",\"settings.shifts\",\"settings.tags\"]"),
            ["Hostess"] = ("Front-desk staff", "[\"dashboard.view\",\"reservations.view\",\"reservations.create\",\"reservations.edit\",\"reservations.assign_table\",\"reservations.change_status\",\"guests.view\",\"guests.create\",\"guests.edit\",\"guests.view_history\",\"tables.view\",\"floor_plan.view\",\"waitlist.view\",\"waitlist.manage\"]"),
            ["GateChecker"] = ("Gate check-in only", "[\"reservations.view\",\"reservations.change_status\",\"guests.view\"]"),
        };

        var updated = 0;
        foreach (var (name, (desc, perms)) in defaultPerms)
        {
            var role = await db.Roles.FirstOrDefaultAsync(r => r.Name == name);
            if (role == null) continue;
            if (role.IsSystem && role.Permissions != "[]") continue; // already backfilled

            role.IsSystem = true;
            role.Description = desc;
            role.Permissions = perms;
            updated++;
        }

        if (updated > 0)
        {
            await db.SaveChangesAsync();
            logger.LogInformation("Backfilled permissions for {Count} existing roles", updated);
        }
    }

    private static async Task SeedAdminUserAsync(ReservaDbContext db, ILogger logger)
    {
        if (await db.Users.AnyAsync(u => u.Email == "admin@reserva.local")) return;

        var adminUser = new User
        {
            Id = Guid.Parse("00000000-0000-0000-0000-000000000001"),
            Username = "admin",
            Email = "admin@reserva.local",
            PasswordHash = BCrypt.Net.BCrypt.HashPassword("Admin@123"),
            Name = "System Admin",
            IsActive = true,
        };

        db.Users.Add(adminUser);

        var adminRole = await db.Roles.FirstAsync(r => r.Name == "Admin");
        db.UserRoles.Add(new UserRole
        {
            UserId = adminUser.Id,
            RoleId = adminRole.Id,
        });

        await db.SaveChangesAsync();
        logger.LogInformation("Seeded admin user (admin@reserva.local / Admin@123)");
    }

    private static async Task SeedDefaultCompanyAsync(ReservaDbContext db, ILogger logger)
    {
        if (await db.Companies.AnyAsync()) return;

        var companyId = Guid.Parse("10000000-0000-0000-0000-000000000001");
        var brandId = Guid.Parse("20000000-0000-0000-0000-000000000001");
        var outletId = Guid.Parse("30000000-0000-0000-0000-000000000001");
        var floorId = Guid.Parse("40000000-0000-0000-0000-000000000001");

        var company = new Company
        {
            Id = companyId,
            Name = "RESERVA Demo Group",
            Timezone = "Africa/Cairo",
            IsActive = true,
        };
        db.Companies.Add(company);

        var brand = new Brand
        {
            Id = brandId,
            CompanyId = companyId,
            Name = "Demo Restaurant",
            PrimaryColor = "#1E40AF",
        };
        db.Brands.Add(brand);

        var outlet = new Outlet
        {
            Id = outletId,
            BrandId = brandId,
            Name = "Demo Outlet — Cairo",
            Address = "Cairo, Egypt",
            Phone = "+201000000000",
            Timezone = "Africa/Cairo",
            OpenTime = new TimeOnly(10, 0),
            CloseTime = new TimeOnly(23, 0),
            SlotDurationMin = 15,
            BufferMin = 15,
            MaxCoversPerSlot = 24,
            LargePartyThreshold = 7,
            LargePartyWeight = 2.0m,
            IsActive = true,
        };
        db.Outlets.Add(outlet);

        var floor = new Floor
        {
            Id = floorId,
            OutletId = outletId,
            Name = "Main Floor",
            SortOrder = 1,
            CanvasWidth = 1200,
            CanvasHeight = 800,
        };
        db.Floors.Add(floor);

        // Seed demo tables
        var tables = new[]
        {
            new Table { FloorId = floorId, OutletId = outletId, TableNumber = "T1", Capacity = 2, MinCapacity = 1, PosX = 100, PosY = 100, Shape = Domain.Enums.TableShape.Round, IsCombinable = false },
            new Table { FloorId = floorId, OutletId = outletId, TableNumber = "T2", Capacity = 2, MinCapacity = 1, PosX = 250, PosY = 100, Shape = Domain.Enums.TableShape.Round, IsCombinable = false },
            new Table { FloorId = floorId, OutletId = outletId, TableNumber = "T3", Capacity = 4, MinCapacity = 2, PosX = 400, PosY = 100, Shape = Domain.Enums.TableShape.Square, IsCombinable = true },
            new Table { FloorId = floorId, OutletId = outletId, TableNumber = "T4", Capacity = 4, MinCapacity = 2, PosX = 550, PosY = 100, Shape = Domain.Enums.TableShape.Square, IsCombinable = true },
            new Table { FloorId = floorId, OutletId = outletId, TableNumber = "T5", Capacity = 6, MinCapacity = 3, PosX = 100, PosY = 300, Shape = Domain.Enums.TableShape.Rectangle, IsCombinable = true },
            new Table { FloorId = floorId, OutletId = outletId, TableNumber = "T6", Capacity = 6, MinCapacity = 3, PosX = 350, PosY = 300, Shape = Domain.Enums.TableShape.Rectangle, IsCombinable = true },
            new Table { FloorId = floorId, OutletId = outletId, TableNumber = "T7", Capacity = 8, MinCapacity = 4, PosX = 600, PosY = 300, Shape = Domain.Enums.TableShape.Oval, IsCombinable = false },
            new Table { FloorId = floorId, OutletId = outletId, TableNumber = "T8", Capacity = 10, MinCapacity = 5, PosX = 250, PosY = 500, Shape = Domain.Enums.TableShape.Rectangle, IsCombinable = false },
        };
        db.Tables.AddRange(tables);

        // Seed default outlet hours (Sunday-Thursday open, Friday-Saturday peak)
        for (int dow = 0; dow < 7; dow++)
        {
            db.OutletHours.Add(new OutletHours
            {
                OutletId = outletId,
                DayOfWeek = dow,
                OpenTime = new TimeOnly(10, 0),
                CloseTime = new TimeOnly(23, 0),
                IsClosed = false,
            });
        }

        // Seed default turnover matrix
        var turnovers = new[]
        {
            new TurnoverMatrix { OutletId = outletId, MinPartySize = 1, MaxPartySize = 2, DurationMin = 60 },
            new TurnoverMatrix { OutletId = outletId, MinPartySize = 3, MaxPartySize = 4, DurationMin = 75 },
            new TurnoverMatrix { OutletId = outletId, MinPartySize = 5, MaxPartySize = 6, DurationMin = 90 },
            new TurnoverMatrix { OutletId = outletId, MinPartySize = 7, MaxPartySize = 10, DurationMin = 120 },
        };
        db.TurnoverMatrices.AddRange(turnovers);

        // Seed Egyptian national holidays for 2025/2026 as blackout dates
        var holidays = new[]
        {
            (new DateOnly(2025, 1, 7), "Coptic Christmas"),
            (new DateOnly(2025, 1, 25), "Revolution Day"),
            (new DateOnly(2025, 3, 30), "Eid al-Fitr"),
            (new DateOnly(2025, 3, 31), "Eid al-Fitr Day 2"),
            (new DateOnly(2025, 4, 1), "Eid al-Fitr Day 3"),
            (new DateOnly(2025, 4, 21), "Coptic Easter"),
            (new DateOnly(2025, 4, 25), "Sinai Liberation Day"),
            (new DateOnly(2025, 5, 1), "Labour Day"),
            (new DateOnly(2025, 6, 6), "Eid al-Adha"),
            (new DateOnly(2025, 6, 7), "Eid al-Adha Day 2"),
            (new DateOnly(2025, 6, 8), "Eid al-Adha Day 3"),
            (new DateOnly(2025, 6, 26), "Islamic New Year"),
            (new DateOnly(2025, 6, 30), "June 30 Revolution"),
            (new DateOnly(2025, 7, 23), "National Day"),
            (new DateOnly(2025, 9, 4), "Prophet's Birthday"),
            (new DateOnly(2025, 10, 6), "Armed Forces Day"),
            (new DateOnly(2026, 1, 7), "Coptic Christmas"),
            (new DateOnly(2026, 1, 25), "Revolution Day"),
        };

        foreach (var (date, reason) in holidays)
        {
            db.BlackoutDates.Add(new BlackoutDate
            {
                OutletId = outletId,
                Date = date,
                Reason = reason,
                BlockType = Domain.Enums.BlockType.Partial,
            });
        }

        // Assign admin to this outlet
        var adminUser = await db.Users.FirstAsync(u => u.Email == "admin@reserva.local");
        var adminRoleAssignment = await db.UserRoles.FirstAsync(ur => ur.UserId == adminUser.Id);
        adminRoleAssignment.BrandId = brandId;
        adminRoleAssignment.OutletId = outletId;

        await db.SaveChangesAsync();
        logger.LogInformation("Seeded demo company, brand, outlet, 8 tables, hours, turnover matrix, and Egyptian holidays");
    }
}
