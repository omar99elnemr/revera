using Microsoft.EntityFrameworkCore;
using Reserva.Domain.Common;
using Reserva.Domain.Entities;

namespace Reserva.Infrastructure.Persistence;

public class ReservaDbContext : DbContext
{
    public ReservaDbContext(DbContextOptions<ReservaDbContext> options) : base(options) { }

    // Group A — Organization
    public DbSet<Company> Companies => Set<Company>();
    public DbSet<Brand> Brands => Set<Brand>();
    public DbSet<Outlet> Outlets => Set<Outlet>();
    public DbSet<Floor> Floors => Set<Floor>();

    // Group B — Tables & Combinations
    public DbSet<Table> Tables => Set<Table>();
    public DbSet<TableCombination> TableCombinations => Set<TableCombination>();
    public DbSet<TableCombinationMember> TableCombinationMembers => Set<TableCombinationMember>();
    public DbSet<TableBlock> TableBlocks => Set<TableBlock>();

    // Group C — Guests
    public DbSet<Guest> Guests => Set<Guest>();
    public DbSet<GuestTag> GuestTags => Set<GuestTag>();
    public DbSet<GuestNote> GuestNotes => Set<GuestNote>();
    public DbSet<GuestDietary> GuestDietaryRestrictions => Set<GuestDietary>();
    public DbSet<GuestReview> GuestReviews => Set<GuestReview>();

    // Group D — Reservations
    public DbSet<Reservation> Reservations => Set<Reservation>();
    public DbSet<ReservationTable> ReservationTables => Set<ReservationTable>();
    public DbSet<ReservationStatusLog> ReservationStatusLogs => Set<ReservationStatusLog>();
    public DbSet<ReservationTag> ReservationTags => Set<ReservationTag>();

    // Group E — Waitlist
    public DbSet<WaitlistEntry> WaitlistEntries => Set<WaitlistEntry>();

    // Group F — Users & RBAC
    public DbSet<User> Users => Set<User>();
    public DbSet<Role> Roles => Set<Role>();
    public DbSet<UserRole> UserRoles => Set<UserRole>();
    public DbSet<RefreshToken> RefreshTokens => Set<RefreshToken>();

    // Group G — Configuration & Pacing
    public DbSet<PacingRule> PacingRules => Set<PacingRule>();
    public DbSet<TurnoverMatrix> TurnoverMatrices => Set<TurnoverMatrix>();
    public DbSet<OutletHours> OutletHours => Set<OutletHours>();
    public DbSet<BlackoutDate> BlackoutDates => Set<BlackoutDate>();

    // Group H — Floor Plan Objects
    public DbSet<Landmark> Landmarks => Set<Landmark>();

    // Group I — Settings & Configuration
    public DbSet<TagDefinition> TagDefinitions => Set<TagDefinition>();
    public DbSet<NotificationTemplate> NotificationTemplates => Set<NotificationTemplate>();
    public DbSet<GeneralConfig> GeneralConfigs => Set<GeneralConfig>();

    // Group J — Audit
    public DbSet<AuditLog> AuditLogs => Set<AuditLog>();

    // Group K — Shifts & Auto-Tagging
    public DbSet<Shift> Shifts => Set<Shift>();
    public DbSet<AutoTagRule> AutoTagRules => Set<AutoTagRule>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(ReservaDbContext).Assembly);
    }

    public override int SaveChanges()
    {
        SetTimestamps();
        return base.SaveChanges();
    }

    public override Task<int> SaveChangesAsync(CancellationToken cancellationToken = default)
    {
        SetTimestamps();
        return base.SaveChangesAsync(cancellationToken);
    }

    private void SetTimestamps()
    {
        var entries = ChangeTracker.Entries<BaseEntity>();
        foreach (var entry in entries)
        {
            if (entry.State == EntityState.Added)
            {
                entry.Entity.CreatedAt = DateTimeOffset.UtcNow;
                entry.Entity.UpdatedAt = DateTimeOffset.UtcNow;
            }
            else if (entry.State == EntityState.Modified)
            {
                entry.Entity.UpdatedAt = DateTimeOffset.UtcNow;
            }
        }
    }
}
