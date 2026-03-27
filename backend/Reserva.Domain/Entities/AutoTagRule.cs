using Reserva.Domain.Common;

namespace Reserva.Domain.Entities;

/// <summary>
/// Defines an automatic tagging rule for guests.
/// When a guest meets the condition, the tag is automatically applied.
/// </summary>
public class AutoTagRule : BaseEntity
{
    public string TagName { get; set; } = string.Empty; // Tag to apply, e.g., "Frequent Diner"

    /// <summary>Condition type: VisitCount, NoShowCount, LifetimeSpend, LastVisitDays</summary>
    public string ConditionType { get; set; } = string.Empty;

    /// <summary>Comparison operator: >=, <=, ==, >, <</summary>
    public string Operator { get; set; } = ">=";

    /// <summary>Threshold value for the condition</summary>
    public decimal Threshold { get; set; }

    /// <summary>Optional outlet scope — null means applies to all outlets</summary>
    public Guid? OutletId { get; set; }
    public Outlet? Outlet { get; set; }

    public bool IsActive { get; set; } = true;
}
