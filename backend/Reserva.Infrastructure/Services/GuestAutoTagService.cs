using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using Reserva.Application.Interfaces;
using Reserva.Infrastructure.Persistence;

namespace Reserva.Infrastructure.Services;

public class GuestAutoTagService : IGuestAutoTagService
{
    private readonly ReservaDbContext _db;
    private readonly ILogger<GuestAutoTagService> _logger;

    public GuestAutoTagService(ReservaDbContext db, ILogger<GuestAutoTagService> logger)
    {
        _db = db;
        _logger = logger;
    }

    public async Task EvaluateGuestAsync(Guid guestId)
    {
        var guest = await _db.Guests
            .Include(g => g.Tags)
            .FirstOrDefaultAsync(g => g.Id == guestId);

        if (guest == null) return;

        var rules = await _db.AutoTagRules
            .Where(r => r.IsActive)
            .ToListAsync();

        foreach (var rule in rules)
        {
            var meetsCondition = EvaluateCondition(guest, rule);
            var hasTag = guest.Tags.Any(t => t.Tag == rule.TagName);

            if (meetsCondition && !hasTag)
            {
                _db.GuestTags.Add(new Domain.Entities.GuestTag
                {
                    GuestId = guest.Id,
                    Tag = rule.TagName,
                    CreatedBy = Guid.Empty, // System auto-tag
                });
                _logger.LogInformation("Auto-tagged guest {GuestId} with '{Tag}'", guestId, rule.TagName);
            }
        }

        await _db.SaveChangesAsync();
    }

    public async Task EvaluateAllGuestsAsync(Guid? outletId = null)
    {
        var guestIds = await _db.Guests.Select(g => g.Id).ToListAsync();
        foreach (var id in guestIds)
        {
            await EvaluateGuestAsync(id);
        }
        _logger.LogInformation("Auto-tag evaluation completed for {Count} guests", guestIds.Count);
    }

    public async Task<IEnumerable<Application.Interfaces.AutoTagRule>> GetRulesAsync()
    {
        var rules = await _db.AutoTagRules.ToListAsync();
        return rules.Select(r => new Application.Interfaces.AutoTagRule
        {
            Id = r.Id,
            TagName = r.TagName,
            ConditionType = r.ConditionType,
            Operator = r.Operator,
            Threshold = r.Threshold,
            IsActive = r.IsActive,
        });
    }

    public async Task<Application.Interfaces.AutoTagRule> UpsertRuleAsync(Application.Interfaces.AutoTagRule rule)
    {
        Domain.Entities.AutoTagRule entity;

        if (rule.Id != Guid.Empty)
        {
            entity = await _db.AutoTagRules.FindAsync(rule.Id)
                     ?? throw new ArgumentException("Rule not found");
            entity.TagName = rule.TagName;
            entity.ConditionType = rule.ConditionType;
            entity.Operator = rule.Operator;
            entity.Threshold = rule.Threshold;
            entity.IsActive = rule.IsActive;
        }
        else
        {
            entity = new Domain.Entities.AutoTagRule
            {
                TagName = rule.TagName,
                ConditionType = rule.ConditionType,
                Operator = rule.Operator,
                Threshold = rule.Threshold,
                IsActive = rule.IsActive,
            };
            _db.AutoTagRules.Add(entity);
        }

        await _db.SaveChangesAsync();

        rule.Id = entity.Id;
        return rule;
    }

    public async Task DeleteRuleAsync(Guid ruleId)
    {
        var entity = await _db.AutoTagRules.FindAsync(ruleId);
        if (entity != null)
        {
            _db.AutoTagRules.Remove(entity);
            await _db.SaveChangesAsync();
        }
    }

    private bool EvaluateCondition(Domain.Entities.Guest guest, Domain.Entities.AutoTagRule rule)
    {
        decimal value = rule.ConditionType switch
        {
            "VisitCount" => guest.VisitCount,
            "NoShowCount" => guest.NoShowCount,
            "LifetimeSpend" => guest.LifetimeSpend ?? 0,
            "LastVisitDays" => guest.LastVisitAt.HasValue
                ? (decimal)(DateTimeOffset.UtcNow - guest.LastVisitAt.Value).TotalDays
                : 9999,
            _ => 0,
        };

        return rule.Operator switch
        {
            ">=" => value >= rule.Threshold,
            "<=" => value <= rule.Threshold,
            "==" => value == rule.Threshold,
            ">" => value > rule.Threshold,
            "<" => value < rule.Threshold,
            _ => false,
        };
    }
}
