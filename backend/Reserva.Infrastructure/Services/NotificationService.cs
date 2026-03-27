using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using Reserva.Application.Interfaces;
using Reserva.Infrastructure.Persistence;

namespace Reserva.Infrastructure.Services;

public class NotificationService : INotificationService
{
    private readonly ReservaDbContext _db;
    private readonly ILogger<NotificationService> _logger;

    public NotificationService(ReservaDbContext db, ILogger<NotificationService> logger)
    {
        _db = db;
        _logger = logger;
    }

    public async Task SendAsync(NotificationRequest request)
    {
        // Load template by TriggerEvent matching
        var template = await _db.NotificationTemplates
            .FirstOrDefaultAsync(t => t.TriggerEvent == request.TemplateKey && t.IsActive);

        if (template == null)
        {
            _logger.LogWarning("Notification template not found: {Key}", request.TemplateKey);
            return;
        }

        // Replace template variables
        var body = template.Body;
        foreach (var (key, value) in request.Variables)
        {
            body = body.Replace($"{{{{{key}}}}}", value);
        }

        var subject = template.Subject;
        foreach (var (key, value) in request.Variables)
        {
            subject = subject.Replace($"{{{{{key}}}}}", value);
        }

        // Dispatch by channel
        switch (request.Channel.ToUpperInvariant())
        {
            case "SMS":
                await SendSmsAsync(request.Recipient, body);
                break;
            case "EMAIL":
                await SendEmailAsync(request.Recipient, subject, body);
                break;
            case "WHATSAPP":
                await SendWhatsAppAsync(request.Recipient, body);
                break;
            default:
                _logger.LogWarning("Unknown notification channel: {Channel}", request.Channel);
                break;
        }
    }

    public async Task SendReservationConfirmationAsync(Guid reservationId)
    {
        var reservation = await _db.Reservations
            .Include(r => r.Guest)
            .Include(r => r.Outlet)
            .FirstOrDefaultAsync(r => r.Id == reservationId);

        if (reservation?.Guest == null) return;

        if (!string.IsNullOrEmpty(reservation.Guest.Phone))
        {
            await SendAsync(new NotificationRequest
            {
                TemplateKey = "Confirmed",
                Channel = "SMS",
                Recipient = reservation.Guest.Phone,
                Variables = BuildReservationVars(reservation),
            });
        }

        if (!string.IsNullOrEmpty(reservation.Guest.Email))
        {
            await SendAsync(new NotificationRequest
            {
                TemplateKey = "Confirmed",
                Channel = "Email",
                Recipient = reservation.Guest.Email,
                Variables = BuildReservationVars(reservation),
            });
        }
    }

    public async Task SendReservationReminderAsync(Guid reservationId)
    {
        var reservation = await _db.Reservations
            .Include(r => r.Guest)
            .Include(r => r.Outlet)
            .FirstOrDefaultAsync(r => r.Id == reservationId);

        if (reservation?.Guest?.Phone == null) return;

        await SendAsync(new NotificationRequest
        {
            TemplateKey = "Reminder",
            Channel = "SMS",
            Recipient = reservation.Guest.Phone,
            Variables = BuildReservationVars(reservation),
        });
    }

    public async Task SendWaitlistTableReadyAsync(Guid waitlistEntryId)
    {
        var entry = await _db.WaitlistEntries
            .Include(w => w.Guest)
            .FirstOrDefaultAsync(w => w.Id == waitlistEntryId);

        if (entry?.Guest?.Phone == null) return;

        await SendAsync(new NotificationRequest
        {
            TemplateKey = "WaitlistReady",
            Channel = "SMS",
            Recipient = entry.Guest.Phone,
            Variables = new Dictionary<string, string>
            {
                ["GuestName"] = entry.Guest.Name,
                ["PartySize"] = entry.PartySize.ToString(),
            },
        });
    }

    public async Task SendCancellationNoticeAsync(Guid reservationId, string reason)
    {
        var reservation = await _db.Reservations
            .Include(r => r.Guest)
            .Include(r => r.Outlet)
            .FirstOrDefaultAsync(r => r.Id == reservationId);

        if (reservation?.Guest == null) return;

        var vars = BuildReservationVars(reservation);
        vars["Reason"] = reason;

        if (!string.IsNullOrEmpty(reservation.Guest.Email))
        {
            await SendAsync(new NotificationRequest
            {
                TemplateKey = "Cancelled",
                Channel = "Email",
                Recipient = reservation.Guest.Email,
                Variables = vars,
            });
        }
    }

    public Task<bool> TestDeliveryAsync(string channel, string recipient)
    {
        _logger.LogInformation("[TEST] Notification test: Channel={Channel}, Recipient={Recipient}", channel, recipient);
        return Task.FromResult(true);
    }

    private Task SendSmsAsync(string phone, string body)
    {
        // TODO: Integrate Twilio / Unifonic / local carrier API
        _logger.LogInformation("[SMS] To={Phone}, Body={Body}", phone, body);
        return Task.CompletedTask;
    }

    private Task SendEmailAsync(string email, string subject, string body)
    {
        // TODO: Integrate SendGrid / Mailgun / SMTP relay
        _logger.LogInformation("[EMAIL] To={Email}, Subject={Subject}, Body={Body}", email, subject, body);
        return Task.CompletedTask;
    }

    private Task SendWhatsAppAsync(string phone, string body)
    {
        // TODO: Integrate WhatsApp Business API
        _logger.LogInformation("[WhatsApp] To={Phone}, Body={Body}", phone, body);
        return Task.CompletedTask;
    }

    private static Dictionary<string, string> BuildReservationVars(Domain.Entities.Reservation reservation)
    {
        return new Dictionary<string, string>
        {
            ["GuestName"] = reservation.Guest?.Name ?? "Guest",
            ["OutletName"] = reservation.Outlet?.Name ?? "",
            ["Date"] = reservation.ReservationStart.ToString("yyyy-MM-dd"),
            ["Time"] = reservation.ReservationStart.ToString("HH:mm"),
            ["PartySize"] = reservation.PartySize.ToString(),
            ["ConfirmationCode"] = reservation.ConfirmationCode ?? "",
        };
    }
}
