using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Reserva.Application.Interfaces;

namespace Reserva.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class NotificationsController : ControllerBase
{
    private readonly INotificationService _notificationService;

    public NotificationsController(INotificationService notificationService) => _notificationService = notificationService;

    /// <summary>Send a test notification to verify delivery</summary>
    [HttpPost("test")]
    [Authorize(Roles = "Admin,FBManager")]
    public async Task<IActionResult> TestDelivery([FromBody] TestNotificationDto dto)
    {
        var success = await _notificationService.TestDeliveryAsync(dto.Channel, dto.Recipient);
        return Ok(new { success, message = success ? "Test notification sent" : "Delivery failed" });
    }

    /// <summary>Send reservation confirmation</summary>
    [HttpPost("send-confirmation/{reservationId}")]
    [Authorize(Roles = "Admin,FBManager,OutletManager,Hostess")]
    public async Task<IActionResult> SendConfirmation(Guid reservationId)
    {
        await _notificationService.SendReservationConfirmationAsync(reservationId);
        return Ok(new { message = "Confirmation sent" });
    }

    /// <summary>Send reservation reminder</summary>
    [HttpPost("send-reminder/{reservationId}")]
    [Authorize(Roles = "Admin,FBManager,OutletManager,Hostess")]
    public async Task<IActionResult> SendReminder(Guid reservationId)
    {
        await _notificationService.SendReservationReminderAsync(reservationId);
        return Ok(new { message = "Reminder sent" });
    }

    /// <summary>Send cancellation notice</summary>
    [HttpPost("send-cancellation/{reservationId}")]
    [Authorize(Roles = "Admin,FBManager,OutletManager,Hostess")]
    public async Task<IActionResult> SendCancellation(Guid reservationId, [FromBody] CancellationDto dto)
    {
        await _notificationService.SendCancellationNoticeAsync(reservationId, dto.Reason);
        return Ok(new { message = "Cancellation notice sent" });
    }
}

public class TestNotificationDto
{
    public string Channel { get; set; } = "SMS";
    public string Recipient { get; set; } = string.Empty;
}

public class CancellationDto
{
    public string Reason { get; set; } = string.Empty;
}
