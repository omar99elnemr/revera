using Reserva.Domain.Common;

namespace Reserva.Domain.Entities;

public class NotificationTemplate : BaseEntity
{
    public string Name { get; set; } = string.Empty;
    public string Channel { get; set; } = "Email"; // Email, SMS
    public string Subject { get; set; } = string.Empty;
    public string Body { get; set; } = string.Empty;
    public string TriggerEvent { get; set; } = string.Empty; // Confirmed, Cancelled, Reminder, etc.
    public bool IsActive { get; set; } = true;
}
