namespace Reserva.Application.Interfaces;

/// <summary>
/// Auto-tagging service that automatically assigns tags to guests based on configurable rules.
/// E.g., "Frequent Diner" after 10+ visits, "Big Spender" over $X lifetime spend, etc.
/// </summary>
public interface IGuestAutoTagService
{
    /// <summary>Evaluate and apply auto-tag rules for a specific guest</summary>
    Task EvaluateGuestAsync(Guid guestId);

    /// <summary>Evaluate all guests (batch job, e.g., nightly)</summary>
    Task EvaluateAllGuestsAsync(Guid? outletId = null);

    /// <summary>Get configured auto-tag rules</summary>
    Task<IEnumerable<AutoTagRule>> GetRulesAsync();

    /// <summary>Create or update an auto-tag rule</summary>
    Task<AutoTagRule> UpsertRuleAsync(AutoTagRule rule);

    /// <summary>Delete an auto-tag rule</summary>
    Task DeleteRuleAsync(Guid ruleId);
}

public class AutoTagRule
{
    public Guid Id { get; set; }
    public string TagName { get; set; } = string.Empty;
    public string Condition { get; set; } = string.Empty; // e.g., "VisitCount >= 10"
    public string ConditionType { get; set; } = string.Empty; // VisitCount, NoShowCount, LifetimeSpend, LastVisitDays
    public string Operator { get; set; } = ">="; // >=, <=, ==, >, <
    public decimal Threshold { get; set; }
    public bool IsActive { get; set; } = true;
}
