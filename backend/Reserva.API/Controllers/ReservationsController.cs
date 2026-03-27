using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using Reserva.API.Hubs;
using Reserva.Application.DTOs.Reservations;
using Reserva.Application.Interfaces;
using Reserva.Domain.Entities;
using Reserva.Domain.Enums;
using Reserva.Infrastructure.Persistence;

namespace Reserva.API.Controllers;

[ApiController]
[Route("api/reservations")]
[Authorize(Policy = "HostessUp")]
public class ReservationsController : ControllerBase
{
    private readonly ReservaDbContext _db;
    private readonly ICurrentUserService _currentUser;
    private readonly IHubContext<ReservationHub> _hub;

    public ReservationsController(ReservaDbContext db, ICurrentUserService currentUser, IHubContext<ReservationHub> hub)
    {
        _db = db;
        _currentUser = currentUser;
        _hub = hub;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll(
        [FromQuery] Guid outletId,
        [FromQuery] string? date,
        [FromQuery] string? status,
        [FromQuery] string? source,
        [FromQuery] string? search,
        [FromQuery] Guid? tagId,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 25)
    {
        var query = _db.Reservations
            .Include(r => r.Guest)
            .Include(r => r.ReservationTables)
            .Include(r => r.ReservationTags)
            .Where(r => r.OutletId == outletId);

        if (!string.IsNullOrEmpty(date) && DateOnly.TryParse(date, out var parsedDate))
        {
            var cairoMidnight = parsedDate.ToDateTime(TimeOnly.MinValue);
            var startOfDay = new DateTimeOffset(cairoMidnight, TimeSpan.Zero).AddHours(-2);
            var endOfDay = startOfDay.AddDays(1);
            query = query.Where(r => r.ReservationStart >= startOfDay && r.ReservationStart < endOfDay);
        }

        if (!string.IsNullOrEmpty(status) && Enum.TryParse<ReservationStatus>(status, true, out var parsedStatus))
        {
            query = query.Where(r => r.Status == parsedStatus);
        }

        if (!string.IsNullOrEmpty(source) && Enum.TryParse<ReservationSource>(source, true, out var parsedSource))
        {
            query = query.Where(r => r.Source == parsedSource);
        }

        if (!string.IsNullOrWhiteSpace(search))
        {
            var s = search.Trim().ToLower();
            var digitsOnly = new string(s.Where(char.IsDigit).ToArray());
            query = query.Where(r =>
                r.ConfirmationCode.ToLower().Contains(s) ||
                (r.Guest != null && (
                    r.Guest.Name.ToLower().Contains(s) ||
                    (r.Guest.Phone != null && r.Guest.Phone.Contains(s)) ||
                    (digitsOnly.Length >= 4 && r.Guest.Phone != null && r.Guest.Phone.Contains(digitsOnly)) ||
                    (r.Guest.Email != null && r.Guest.Email.ToLower().Contains(s))
                )));
        }

        if (tagId.HasValue)
        {
            query = query.Where(r => r.ReservationTags.Any(rt => rt.TagDefinitionId == tagId.Value));
        }

        var total = await query.CountAsync();
        var reservations = await query
            .OrderBy(r => r.ReservationStart)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(r => new ReservationDto
            {
                Id = r.Id,
                GuestId = r.GuestId,
                GuestName = r.Guest != null ? r.Guest.Name : null,
                GuestPhone = r.Guest != null ? r.Guest.Phone : null,
                OutletId = r.OutletId,
                PartySize = r.PartySize,
                ReservationStart = r.ReservationStart,
                ReservationEnd = r.ReservationEnd,
                Status = r.Status.ToString(),
                Source = r.Source.ToString(),
                Type = r.Type.ToString(),
                SpecialRequests = r.SpecialRequests,
                InternalNotes = r.InternalNotes,
                ConfirmationCode = r.ConfirmationCode,
                TableIds = r.ReservationTables.Select(rt => rt.TableId).ToList(),
                TagIds = r.ReservationTags.Select(rt => rt.TagDefinitionId).ToList(),
                AttendedMale = r.AttendedMale,
                AttendedFemale = r.AttendedFemale,
                AttendedChildren = r.AttendedChildren,
            })
            .ToListAsync();

        return Ok(new { data = reservations, total, page, pageSize });
    }

    [HttpGet("{id:guid}")]
    public async Task<IActionResult> GetById(Guid id)
    {
        var r = await _db.Reservations
            .Include(x => x.Guest)
            .Include(x => x.ReservationTables).ThenInclude(rt => rt.Table)
            .Include(x => x.ReservationTags)
            .Include(x => x.StatusLogs)
            .FirstOrDefaultAsync(x => x.Id == id);

        if (r == null) return NotFound();

        return Ok(new ReservationDetailDto
        {
            Id = r.Id,
            GuestId = r.GuestId,
            GuestName = r.Guest?.Name,
            GuestPhone = r.Guest?.Phone,
            GuestEmail = r.Guest?.Email,
            GuestVipStatus = r.Guest?.VipStatus.ToString(),
            OutletId = r.OutletId,
            PartySize = r.PartySize,
            ReservationStart = r.ReservationStart,
            ReservationEnd = r.ReservationEnd,
            Status = r.Status.ToString(),
            Source = r.Source.ToString(),
            Type = r.Type.ToString(),
            SpecialRequests = r.SpecialRequests,
            InternalNotes = r.InternalNotes,
            ConfirmationCode = r.ConfirmationCode,
            CreatedAt = r.CreatedAt,
            TableIds = r.ReservationTables.Select(rt => rt.TableId).ToList(),
            TagIds = r.ReservationTags.Select(rt => rt.TagDefinitionId).ToList(),
            AttendedMale = r.AttendedMale,
            AttendedFemale = r.AttendedFemale,
            AttendedChildren = r.AttendedChildren,
            Tables = r.ReservationTables.Where(rt => rt.Table != null).Select(rt => new TableInfoDto
            {
                Id = rt.Table.Id,
                TableNumber = rt.Table.TableNumber,
                Capacity = rt.Table.Capacity,
                Shape = rt.Table.Shape.ToString(),
            }).ToList(),
            StatusHistory = r.StatusLogs.OrderByDescending(l => l.ChangedAt).Select(l => new StatusLogDto
            {
                FromStatus = l.FromStatus.ToString(),
                ToStatus = l.ToStatus.ToString(),
                ChangedAt = l.ChangedAt,
                Reason = l.Reason,
            }).ToList(),
        });
    }

    [HttpPut("{id:guid}")]
    public async Task<IActionResult> Update(Guid id, [FromBody] UpdateReservationRequest request)
    {
        var reservation = await _db.Reservations.FindAsync(id);
        if (reservation == null) return NotFound();

        if (request.PartySize.HasValue)
            reservation.PartySize = request.PartySize.Value;

        if (request.ReservationStart.HasValue)
        {
            var turnover = await _db.TurnoverMatrices
                .Where(t => t.OutletId == reservation.OutletId && t.MinPartySize <= reservation.PartySize && t.MaxPartySize >= reservation.PartySize)
                .FirstOrDefaultAsync();
            var outlet = await _db.Outlets.FindAsync(reservation.OutletId);
            var durationMin = turnover?.DurationMin ?? 90;
            var buffer = outlet?.BufferMin ?? 15;
            reservation.ReservationStart = request.ReservationStart.Value;
            reservation.ReservationEnd = request.ReservationStart.Value.AddMinutes(durationMin + buffer);
        }

        if (!string.IsNullOrEmpty(request.Source))
            reservation.Source = Enum.Parse<ReservationSource>(request.Source, true);

        if (request.SpecialRequests != null)
            reservation.SpecialRequests = request.SpecialRequests;

        if (request.InternalNotes != null)
            reservation.InternalNotes = request.InternalNotes;

        if (request.TagIds != null)
        {
            var existingTags = await _db.ReservationTags.Where(t => t.ReservationId == id).ToListAsync();
            _db.ReservationTags.RemoveRange(existingTags);
            
            foreach(var tagId in request.TagIds)
            {
                _db.ReservationTags.Add(new ReservationTag {
                    Id = Guid.NewGuid(),
                    ReservationId = id,
                    TagDefinitionId = tagId,
                    CreatedBy = _currentUser.UserId ?? Guid.Empty
                });
            }
        }

        await _db.SaveChangesAsync();
        return Ok(new { id = reservation.Id });
    }

    [HttpPost("{id:guid}/assign-table")]
    public async Task<IActionResult> AssignTable(Guid id, [FromBody] AssignTableRequest request)
    {
        var reservation = await _db.Reservations
            .Include(r => r.ReservationTables)
            .FirstOrDefaultAsync(r => r.Id == id);
        if (reservation == null) return NotFound();

        // Release old tables
        foreach (var rt in reservation.ReservationTables.ToList())
        {
            var oldTable = await _db.Tables.FindAsync(rt.TableId);
            if (oldTable != null) oldTable.Status = TableStatus.Available;
            _db.ReservationTables.Remove(rt);
        }

        // Assign new tables
        var isFirst = true;
        foreach (var tableId in request.TableIds)
        {
            _db.ReservationTables.Add(new ReservationTable
            {
                Id = Guid.NewGuid(),
                ReservationId = id,
                TableId = tableId,
                IsPrimary = isFirst,
            });
            isFirst = false;

            var table = await _db.Tables.FindAsync(tableId);
            if (table != null && reservation.Status != ReservationStatus.Cancelled && reservation.Status != ReservationStatus.Completed)
                table.Status = TableStatus.Reserved;
        }

        await _db.SaveChangesAsync();
        return Ok(new { id = reservation.Id, tableIds = request.TableIds });
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateReservationRequest request)
    {
        var outlet = await _db.Outlets.FindAsync(request.OutletId);
        if (outlet == null) return BadRequest(new { message = "Outlet not found" });

        // Enforce require_phone config
        var requirePhone = await _db.GeneralConfigs.FirstOrDefaultAsync(c => c.Key == "require_phone_for_booking" && (c.OutletId == request.OutletId || c.OutletId == null));
        if (requirePhone?.Value?.Equals("true", StringComparison.OrdinalIgnoreCase) == true
            && !request.GuestId.HasValue && string.IsNullOrWhiteSpace(request.GuestPhone))
            return BadRequest(new { message = "Phone number is required for booking" });

        // Enforce blocked guest check
        if (request.GuestId.HasValue)
        {
            var guest = await _db.Guests.FindAsync(request.GuestId.Value);
            if (guest?.IsBlocked == true)
                return BadRequest(new { message = "This guest is currently blocked and cannot make reservations" });
        }

        // Check for duplicate booking (same guest, same time, same outlet)
        if (request.GuestId.HasValue)
        {
            var hasDuplicate = await _db.Reservations.AnyAsync(r =>
                r.GuestId == request.GuestId.Value &&
                r.OutletId == request.OutletId &&
                r.ReservationStart == request.ReservationStart &&
                r.Status != ReservationStatus.Cancelled && r.Status != ReservationStatus.NoShow);
            if (hasDuplicate)
                return BadRequest(new { message = "This guest already has a reservation at this time" });
        }

        // Calculate end time from turnover matrix
        var turnover = await _db.TurnoverMatrices
            .Where(t => t.OutletId == request.OutletId && t.MinPartySize <= request.PartySize && t.MaxPartySize >= request.PartySize)
            .FirstOrDefaultAsync();

        var durationMin = turnover?.DurationMin ?? 90;

        // Auto-create guest if name provided but no guestId
        Guid? guestId = request.GuestId;
        if (!guestId.HasValue && !string.IsNullOrWhiteSpace(request.GuestName))
        {
            // Try to find existing guest by phone first
            Guest? existingGuest = null;
            if (!string.IsNullOrWhiteSpace(request.GuestPhone))
            {
                existingGuest = await _db.Guests.FirstOrDefaultAsync(g => g.Phone == request.GuestPhone);
            }

            if (existingGuest != null)
            {
                guestId = existingGuest.Id;
            }
            else
            {
                var newGuest = new Guest
                {
                    Id = Guid.NewGuid(),
                    Name = request.GuestName.Trim(),
                    Phone = request.GuestPhone,
                    Email = request.GuestEmail,
                };
                _db.Guests.Add(newGuest);
                guestId = newGuest.Id;

                // Assign guest tags if provided
                if (request.GuestTagIds?.Count > 0)
                {
                    foreach (var tagId in request.GuestTagIds)
                    {
                        var tagDef = await _db.TagDefinitions.FindAsync(tagId);
                        if (tagDef == null || tagDef.Scope != "Guest") continue;
                        _db.GuestTags.Add(new GuestTag
                        {
                            GuestId = newGuest.Id,
                            Tag = tagDef.Name,
                            TagDefinitionId = tagId,
                            CreatedBy = _currentUser.UserId ?? Guid.Empty,
                        });
                    }
                }
            }
        }

        var confirmationCode = GenerateConfirmationCode();
        var reservationId = Guid.NewGuid();

        var reservation = new Reservation
        {
            Id = reservationId,
            GuestId = guestId,
            OutletId = request.OutletId,
            PartySize = request.PartySize,
            ReservationStart = request.ReservationStart,
            ReservationEnd = request.ReservationStart.AddMinutes(durationMin + outlet.BufferMin),
            Status = ReservationStatus.Confirmed,
            Source = Enum.Parse<ReservationSource>(request.Source, true),
            Type = !string.IsNullOrEmpty(request.Type) ? Enum.Parse<ReservationType>(request.Type, true) : ReservationType.DineIn,
            SpecialRequests = request.SpecialRequests,
            InternalNotes = request.InternalNotes,
            ConfirmationCode = confirmationCode,
            CreatedByUserId = _currentUser.UserId,
        };

        _db.Reservations.Add(reservation);

        // Assign tables
        if (request.TableIds?.Count > 0)
        {
            var isFirst = true;
            foreach (var tableId in request.TableIds)
            {
                _db.ReservationTables.Add(new ReservationTable
                {
                    Id = Guid.NewGuid(),
                    ReservationId = reservationId,
                    TableId = tableId,
                    IsPrimary = isFirst,
                });
                isFirst = false;

                // Mark table as Reserved
                var table = await _db.Tables.FindAsync(tableId);
                if (table != null) table.Status = TableStatus.Reserved;
            }
        }

        // Assign tags
        if (request.TagIds?.Count > 0)
        {
            foreach (var tagId in request.TagIds)
            {
                _db.ReservationTags.Add(new ReservationTag
                {
                    Id = Guid.NewGuid(),
                    ReservationId = reservationId,
                    TagDefinitionId = tagId,
                    CreatedBy = _currentUser.UserId ?? Guid.Empty,
                });
            }
        }

        // Status log
        _db.ReservationStatusLogs.Add(new ReservationStatusLog
        {
            Id = Guid.NewGuid(),
            ReservationId = reservationId,
            FromStatus = ReservationStatus.Requested,
            ToStatus = ReservationStatus.Confirmed,
            ChangedBy = _currentUser.UserId,
        });

        await _db.SaveChangesAsync();

        await _hub.Clients.Group($"outlet-{reservation.OutletId}").SendAsync("ReservationCreated", new { reservation.Id, reservation.OutletId });

        return CreatedAtAction(nameof(GetById), new { id = reservation.Id }, new { id = reservation.Id, confirmationCode, guestId });
    }

    [HttpGet("availability")]
    public async Task<IActionResult> CheckAvailability(
        [FromQuery] Guid outletId,
        [FromQuery] string date,
        [FromQuery] int partySize = 2)
    {
        var outlet = await _db.Outlets.FindAsync(outletId);
        if (outlet == null) return NotFound();

        if (!DateOnly.TryParse(date, out var parsedDate))
            return BadRequest(new { message = "Invalid date" });

        var openTime = outlet.OpenTime;
        var closeTime = outlet.CloseTime;
        var slotDuration = outlet.SlotDurationMin;

        // Get existing reservations for the date
        var startOfDay = new DateTimeOffset(parsedDate.ToDateTime(TimeOnly.MinValue), TimeSpan.Zero).AddHours(-2);
        var endOfDay = startOfDay.AddDays(1);

        var existingReservations = await _db.Reservations
            .Where(r => r.OutletId == outletId
                && r.ReservationStart >= startOfDay
                && r.ReservationStart < endOfDay
                && r.Status != ReservationStatus.Cancelled
                && r.Status != ReservationStatus.NoShow)
            .ToListAsync();

        // Get available tables for the party size
        var tables = await _db.Tables
            .Where(t => t.OutletId == outletId && t.IsActive && t.Capacity >= partySize)
            .ToListAsync();

        var slots = new List<object>();
        var current = openTime;
        while (current < closeTime)
        {
            var slotStart = new DateTimeOffset(parsedDate.ToDateTime(current), TimeSpan.Zero).AddHours(-2);
            var overlapping = existingReservations.Count(r =>
                r.ReservationStart < slotStart.AddMinutes(slotDuration) &&
                r.ReservationEnd > slotStart);

            var availableTableCount = tables.Count - overlapping;
            slots.Add(new
            {
                time = current.ToString("HH:mm"),
                available = availableTableCount > 0,
                availableTables = Math.Max(0, availableTableCount),
                coversBooked = existingReservations
                    .Where(r => r.ReservationStart >= slotStart && r.ReservationStart < slotStart.AddMinutes(slotDuration))
                    .Sum(r => r.PartySize),
            });

            current = current.AddMinutes(slotDuration);
        }

        return Ok(new { date = parsedDate.ToString("yyyy-MM-dd"), slots });
    }

    [HttpPatch("{id:guid}/status")]
    public async Task<IActionResult> UpdateStatus(Guid id, [FromBody] UpdateReservationStatusRequest request)
    {
        var reservation = await _db.Reservations.FindAsync(id);
        if (reservation == null) return NotFound();

        var oldStatus = reservation.Status;
        if (!Enum.TryParse<ReservationStatus>(request.Status, true, out var newStatus))
            return BadRequest(new { message = "Invalid status" });

        // Validate status transitions
        var validTransitions = new Dictionary<ReservationStatus, ReservationStatus[]>
        {
            { ReservationStatus.Requested, new[] { ReservationStatus.Confirmed, ReservationStatus.Cancelled, ReservationStatus.NoShow } },
            { ReservationStatus.Confirmed, new[] { ReservationStatus.Seated, ReservationStatus.Cancelled, ReservationStatus.NoShow } },
            { ReservationStatus.Seated, new[] { ReservationStatus.Completed, ReservationStatus.Cancelled } },
            { ReservationStatus.Completed, Array.Empty<ReservationStatus>() },
            { ReservationStatus.Cancelled, new[] { ReservationStatus.Confirmed } },
            { ReservationStatus.NoShow, Array.Empty<ReservationStatus>() },
        };
        if (validTransitions.TryGetValue(oldStatus, out var allowed) && !allowed.Contains(newStatus))
            return BadRequest(new { message = $"Cannot transition from {oldStatus} to {newStatus}" });

        reservation.Status = newStatus;

        // Ensure Check In logs Attended counts
        if (newStatus == ReservationStatus.Seated || newStatus == ReservationStatus.Completed)
        {
            if (request.AttendedMale.HasValue) reservation.AttendedMale = request.AttendedMale.Value;
            if (request.AttendedFemale.HasValue) reservation.AttendedFemale = request.AttendedFemale.Value;
            if (request.AttendedChildren.HasValue) reservation.AttendedChildren = request.AttendedChildren.Value;
            
            if (newStatus == ReservationStatus.Seated && !reservation.SeatedAt.HasValue)
                reservation.SeatedAt = DateTimeOffset.UtcNow;
        }

        // Record amount spent on completion
        if (request.AmountSpent.HasValue && request.AmountSpent.Value > 0)
            reservation.AmountSpent = request.AmountSpent.Value;

        if (newStatus == ReservationStatus.Cancelled)
        {
            reservation.CancelledAt = DateTimeOffset.UtcNow;
            reservation.CancellationReason = request.Reason;
            // Release assigned tables
            var rTables = await _db.ReservationTables.Where(rt => rt.ReservationId == id).ToListAsync();
            foreach (var rt in rTables)
            {
                var tbl = await _db.Tables.FindAsync(rt.TableId);
                if (tbl != null) tbl.Status = TableStatus.Available;
            }
        }
        else if (oldStatus == ReservationStatus.Cancelled && newStatus == ReservationStatus.Confirmed)
        {
            reservation.CancelledAt = null;
            reservation.CancellationReason = null;

            var rTables = await _db.ReservationTables.Where(rt => rt.ReservationId == id).ToListAsync();
            foreach (var rt in rTables)
            {
                var tbl = await _db.Tables.FindAsync(rt.TableId);
                if (tbl != null) tbl.Status = TableStatus.Reserved;
            }
        }

        _db.ReservationStatusLogs.Add(new ReservationStatusLog
        {
            ReservationId = reservation.Id,
            FromStatus = oldStatus,
            ToStatus = newStatus,
            ChangedBy = _currentUser.UserId,
            Reason = request.Reason,
        });

        // Update guest stats & auto-tagging
        if (reservation.GuestId.HasValue)
        {
            var guest = await _db.Guests.FindAsync(reservation.GuestId.Value);
            if (guest != null)
            {
                if (newStatus == ReservationStatus.Completed)
                {
                    guest.VisitCount++;
                    guest.LastVisitAt = DateTimeOffset.UtcNow;
                    if (request.AmountSpent.HasValue && request.AmountSpent.Value > 0)
                        guest.LifetimeSpend = (guest.LifetimeSpend ?? 0) + request.AmountSpent.Value;

                    // Auto-VIP: promote guest based on visits
                    var autoVipThreshold = 10; // default
                    try { autoVipThreshold = await _db.GeneralConfigs.Where(c => c.Key == "auto_vip_after_visits").Select(c => c.Value).FirstOrDefaultAsync() is string v && int.TryParse(v, out var tv) ? tv : 10; } catch { }
                    if (guest.VisitCount >= autoVipThreshold && guest.VipStatus == VipStatus.None)
                        guest.VipStatus = VipStatus.Silver;
                    if (guest.VisitCount >= autoVipThreshold * 2 && guest.VipStatus == VipStatus.Silver)
                        guest.VipStatus = VipStatus.Gold;
                    if (guest.VisitCount >= autoVipThreshold * 4 && guest.VipStatus == VipStatus.Gold)
                        guest.VipStatus = VipStatus.Platinum;

                    // Auto Frequent Guest tag: if visits exceed threshold
                    var frequentGuestThreshold = 10;
                    try { frequentGuestThreshold = await _db.GeneralConfigs.Where(c => c.Key == "frequent_guest_threshold").Select(c => c.Value).FirstOrDefaultAsync() is string fg && int.TryParse(fg, out var fgt) ? fgt : 10; } catch { }
                    if (guest.VisitCount >= frequentGuestThreshold)
                    {
                        var hasFrequentTag = await _db.GuestTags.AnyAsync(t => t.GuestId == guest.Id && t.Tag == "Frequent Guest");
                        if (!hasFrequentTag)
                        {
                            var frequentTagDef = await _db.TagDefinitions.FirstOrDefaultAsync(t => t.Name == "Frequent Guest" && t.Scope == "Guest");
                            _db.GuestTags.Add(new GuestTag { GuestId = guest.Id, Tag = "Frequent Guest", TagDefinitionId = frequentTagDef?.Id, CreatedBy = _currentUser.UserId ?? Guid.Empty });
                        }
                    }

                    // Auto Big Spender tag: if lifetime spend exceeds threshold
                    var bigSpenderThreshold = 5000m;
                    try { bigSpenderThreshold = await _db.GeneralConfigs.Where(c => c.Key == "big_spender_threshold").Select(c => c.Value).FirstOrDefaultAsync() is string bs && decimal.TryParse(bs, out var bsv) ? bsv : 5000m; } catch { }
                    if ((guest.LifetimeSpend ?? 0) >= bigSpenderThreshold)
                    {
                        var hasTag = await _db.GuestTags.AnyAsync(t => t.GuestId == guest.Id && t.Tag == "Big Spender");
                        if (!hasTag)
                        {
                            var tagDef = await _db.TagDefinitions.FirstOrDefaultAsync(t => t.Name == "Big Spender" && t.Scope == "Guest");
                            _db.GuestTags.Add(new GuestTag { GuestId = guest.Id, Tag = "Big Spender", TagDefinitionId = tagDef?.Id, CreatedBy = _currentUser.UserId ?? Guid.Empty });
                        }
                    }
                }
                else if (newStatus == ReservationStatus.NoShow)
                {
                    guest.NoShowCount++;
                    // Auto-tag frequent no-shows
                    if (guest.NoShowCount >= 3)
                    {
                        var hasTag = await _db.GuestTags.AnyAsync(t => t.GuestId == guest.Id && t.Tag == "Frequent No-Show");
                        if (!hasTag)
                        {
                            var tagDef = await _db.TagDefinitions.FirstOrDefaultAsync(t => t.Name == "Frequent No-Show" && t.Scope == "Guest");
                            _db.GuestTags.Add(new GuestTag { GuestId = guest.Id, Tag = "Frequent No-Show", TagDefinitionId = tagDef?.Id, CreatedBy = _currentUser.UserId ?? Guid.Empty });
                        }
                    }
                }
                else if (newStatus == ReservationStatus.Cancelled)
                {
                    guest.CancellationCount++;
                }
                else if (oldStatus == ReservationStatus.Cancelled && newStatus == ReservationStatus.Confirmed)
                {
                    guest.CancellationCount = Math.Max(0, guest.CancellationCount - 1);
                }
            }
        }

        await _db.SaveChangesAsync();

        await _hub.Clients.Group($"outlet-{reservation.OutletId}").SendAsync("ReservationStatusChanged", new { reservation.Id, Status = newStatus.ToString() });

        return Ok(new { id = reservation.Id, status = newStatus.ToString() });
    }

    [HttpDelete("{id:guid}")]
    [Authorize(Policy = "OutletManagerUp")]
    public async Task<IActionResult> Delete(Guid id)
    {
        var reservation = await _db.Reservations.FindAsync(id);
        if (reservation == null) return NotFound();

        _db.Reservations.Remove(reservation);
        await _db.SaveChangesAsync();
        return NoContent();
    }

    private static string GenerateConfirmationCode()
    {
        const string chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
        var random = new Random();
        return new string(Enumerable.Range(0, 6).Select(_ => chars[random.Next(chars.Length)]).ToArray());
    }
}
