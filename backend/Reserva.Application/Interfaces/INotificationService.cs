namespace Reserva.Application.Interfaces;

/// <summary>
/// Provider-agnostic notification service for SMS, Email, and WhatsApp.
/// Supports multi-language templates (AR/EN) and various notification triggers.
/// </summary>
public interface INotificationService
{
    /// <summary>Send a notification using a template key</summary>
    Task SendAsync(NotificationRequest request);

    /// <summary>Send reservation confirmation to guest</summary>
    Task SendReservationConfirmationAsync(Guid reservationId);

    /// <summary>Send reservation reminder (24h before)</summary>
    Task SendReservationReminderAsync(Guid reservationId);

    /// <summary>Send table-ready notification for waitlist</summary>
    Task SendWaitlistTableReadyAsync(Guid waitlistEntryId);

    /// <summary>Send cancellation notification to guest</summary>
    Task SendCancellationNoticeAsync(Guid reservationId, string reason);

    /// <summary>Test notification delivery</summary>
    Task<bool> TestDeliveryAsync(string channel, string recipient);
}

public class NotificationRequest
{
    public string TemplateKey { get; set; } = string.Empty;
    public string Channel { get; set; } = "SMS"; // SMS, Email, WhatsApp
    public string Recipient { get; set; } = string.Empty;
    public string Language { get; set; } = "en";
    public Dictionary<string, string> Variables { get; set; } = new();
}
