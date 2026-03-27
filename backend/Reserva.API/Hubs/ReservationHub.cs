using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;

namespace Reserva.API.Hubs;

[Authorize(Policy = "HostessUp")]
public class ReservationHub : Hub
{
    public override async Task OnConnectedAsync()
    {
        var outletId = Context.GetHttpContext()?.Request.Query["outletId"].ToString();
        if (!string.IsNullOrEmpty(outletId))
        {
            await Groups.AddToGroupAsync(Context.ConnectionId, $"outlet-{outletId}");
        }
        await base.OnConnectedAsync();
    }

    public override async Task OnDisconnectedAsync(Exception? exception)
    {
        await base.OnDisconnectedAsync(exception);
    }
}
