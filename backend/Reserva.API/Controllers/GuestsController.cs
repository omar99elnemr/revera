using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Reserva.Application.DTOs.Guests;
using Reserva.Application.Interfaces;
using Reserva.Domain.Entities;
using Reserva.Domain.Enums;
using Reserva.Infrastructure.Persistence;

namespace Reserva.API.Controllers;

[ApiController]
[Route("api/guests")]
[Authorize(Policy = "HostessUp")]
public class GuestsController : ControllerBase
{
    private readonly ReservaDbContext _db;
    private readonly ICurrentUserService _currentUser;

    public GuestsController(ReservaDbContext db, ICurrentUserService currentUser)
    {
        _db = db;
        _currentUser = currentUser;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll([FromQuery] string? search, [FromQuery] Guid? tagId, [FromQuery] string? vipStatus, [FromQuery] bool? isBlocked, [FromQuery] int page = 1, [FromQuery] int pageSize = 25)
    {
        var query = _db.Guests
            .Include(g => g.Tags)
            .Include(g => g.DietaryRestrictions)
            .AsQueryable();

        if (isBlocked.HasValue)
        {
            query = query.Where(g => g.IsBlocked == isBlocked.Value);
        }

        if (!string.IsNullOrWhiteSpace(search))
        {
            var s = search.Trim().ToLower();
            var digitsOnly = new string(s.Where(char.IsDigit).ToArray());
            query = query.Where(g =>
                g.Name.ToLower().Contains(s) ||
                (g.Phone != null && g.Phone.Contains(s)) ||
                (digitsOnly.Length >= 4 && g.Phone != null && g.Phone.Contains(digitsOnly)) ||
                (g.Email != null && g.Email.ToLower().Contains(s)) ||
                (g.MembershipCode != null && g.MembershipCode.ToLower().Contains(s)));
        }

        if (tagId.HasValue)
        {
            query = query.Where(g => g.Tags.Any(t => t.TagDefinitionId == tagId.Value));
        }

        if (!string.IsNullOrEmpty(vipStatus) && Enum.TryParse<VipStatus>(vipStatus, true, out var parsedVip))
        {
            query = query.Where(g => g.VipStatus == parsedVip);
        }

        var total = await query.CountAsync();
        var guests = await query
            .OrderByDescending(g => g.CreatedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(g => new GuestDto
            {
                Id = g.Id,
                Name = g.Name,
                Phone = g.Phone,
                PhoneCountryCode = g.PhoneCountryCode,
                Email = g.Email,
                VipStatus = g.VipStatus.ToString(),
                SeatingPreference = g.SeatingPreference.ToString(),
                PreferredLanguage = g.PreferredLanguage,
                VisitCount = g.VisitCount,
                NoShowCount = g.NoShowCount,
                CancellationCount = g.CancellationCount,
                LastVisitAt = g.LastVisitAt,
                LifetimeSpend = g.LifetimeSpend,
                AverageSpend = g.VisitCount > 0 && g.LifetimeSpend.HasValue ? Math.Round(g.LifetimeSpend.Value / g.VisitCount, 2) : null,
                Birthday = g.Birthday.HasValue ? g.Birthday.Value.ToString("yyyy-MM-dd") : null,
                IsBlocked = g.IsBlocked,
                BlockReason = g.BlockReason,
                PhotoUrl = g.PhotoUrl,
                Gender = g.Gender,
                Nationality = g.Nationality,
                Instagram = g.Instagram,
                FacebookUrl = g.FacebookUrl,
                CompanyName = g.CompanyName,
                Position = g.Position,
                Address = g.Address,
                MembershipCode = g.MembershipCode,
                CreatedAt = g.CreatedAt,
                Tags = g.Tags.Select(t => t.Tag).ToList(),
                DietaryRestrictions = g.DietaryRestrictions.Select(d => d.Restriction).ToList(),
                TotalReservations = g.Reservations.Count,
            })
            .ToListAsync();

        return Ok(new { data = guests, total, page, pageSize });
    }

    [HttpGet("{id:guid}")]
    public async Task<IActionResult> GetById(Guid id)
    {
        var guest = await _db.Guests
            .Include(g => g.Tags)
            .Include(g => g.DietaryRestrictions)
            .Include(g => g.Notes)
            .Include(g => g.Reviews)
            .Include(g => g.Reservations)
            .FirstOrDefaultAsync(g => g.Id == id);

        if (guest == null) return NotFound();

        var avgRating = guest.Reviews.Count > 0 ? Math.Round(guest.Reviews.Average(r => r.Rating), 1) : 0;

        return Ok(new GuestDto
        {
            Id = guest.Id,
            Name = guest.Name,
            Phone = guest.Phone,
            PhoneCountryCode = guest.PhoneCountryCode,
            Email = guest.Email,
            VipStatus = guest.VipStatus.ToString(),
            SeatingPreference = guest.SeatingPreference.ToString(),
            PreferredLanguage = guest.PreferredLanguage,
            VisitCount = guest.VisitCount,
            NoShowCount = guest.NoShowCount,
            CancellationCount = guest.CancellationCount,
            LastVisitAt = guest.LastVisitAt,
            LifetimeSpend = guest.LifetimeSpend,
            AverageSpend = guest.VisitCount > 0 && guest.LifetimeSpend.HasValue ? Math.Round(guest.LifetimeSpend.Value / guest.VisitCount, 2) : null,
            Birthday = guest.Birthday.HasValue ? guest.Birthday.Value.ToString("yyyy-MM-dd") : null,
            IsBlocked = guest.IsBlocked,
            BlockReason = guest.BlockReason,
            PhotoUrl = guest.PhotoUrl,
            Gender = guest.Gender,
            Nationality = guest.Nationality,
            Instagram = guest.Instagram,
            FacebookUrl = guest.FacebookUrl,
            CompanyName = guest.CompanyName,
            Position = guest.Position,
            Address = guest.Address,
            MembershipCode = guest.MembershipCode,
            CreatedAt = guest.CreatedAt,
            Tags = guest.Tags.Select(t => t.Tag).ToList(),
            DietaryRestrictions = guest.DietaryRestrictions.Select(d => d.Restriction).ToList(),
            TotalReservations = guest.Reservations.Count,
            AverageRating = avgRating,
        });
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateGuestRequest request)
    {
        var guest = new Guest
        {
            Name = request.Name.Trim(),
            Phone = request.Phone,
            PhoneCountryCode = request.PhoneCountryCode,
            Email = request.Email,
            VipStatus = Enum.Parse<VipStatus>(request.VipStatus, true),
            SeatingPreference = Enum.Parse<SeatingPreference>(request.SeatingPreference, true),
            Birthday = string.IsNullOrEmpty(request.Birthday) ? null : DateOnly.Parse(request.Birthday),
            Gender = request.Gender,
            Nationality = request.Nationality,
            Instagram = request.Instagram,
            FacebookUrl = request.FacebookUrl,
            CompanyName = request.CompanyName,
            Position = request.Position,
            Address = request.Address,
            MembershipCode = request.MembershipCode,
        };

        _db.Guests.Add(guest);

        foreach (var tag in request.Tags)
        {
            _db.GuestTags.Add(new GuestTag
            {
                GuestId = guest.Id,
                Tag = tag,
                CreatedBy = _currentUser.UserId ?? Guid.Empty,
            });
        }

        foreach (var diet in request.DietaryRestrictions)
        {
            _db.GuestDietaryRestrictions.Add(new GuestDietary
            {
                GuestId = guest.Id,
                Restriction = diet,
            });
        }

        await _db.SaveChangesAsync();
        return CreatedAtAction(nameof(GetById), new { id = guest.Id }, new { id = guest.Id });
    }

    [HttpGet("{id:guid}/reservations")]
    public async Task<IActionResult> GetReservations(Guid id, [FromQuery] int page = 1, [FromQuery] int pageSize = 20)
    {
        var guest = await _db.Guests.FindAsync(id);
        if (guest == null) return NotFound();

        var query = _db.Reservations
            .Include(r => r.ReservationTables)
            .Where(r => r.GuestId == id);

        var total = await query.CountAsync();
        var reservations = await query
            .OrderByDescending(r => r.ReservationStart)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(r => new
            {
                r.Id,
                r.OutletId,
                r.PartySize,
                r.ReservationStart,
                r.ReservationEnd,
                Status = r.Status.ToString(),
                Source = r.Source.ToString(),
                r.SpecialRequests,
                r.ConfirmationCode,
                TableIds = r.ReservationTables.Select(rt => rt.TableId).ToList(),
            })
            .ToListAsync();

        return Ok(new { data = reservations, total, page, pageSize });
    }

    [HttpPut("{id:guid}")]
    public async Task<IActionResult> Update(Guid id, [FromBody] UpdateGuestRequest request)
    {
        var guest = await _db.Guests.FindAsync(id);
        if (guest == null) return NotFound();

        guest.Name = request.Name.Trim();
        guest.Phone = request.Phone;
        guest.PhoneCountryCode = request.PhoneCountryCode;
        guest.Email = request.Email;
        guest.VipStatus = Enum.Parse<VipStatus>(request.VipStatus, true);
        guest.SeatingPreference = Enum.Parse<SeatingPreference>(request.SeatingPreference, true);
        guest.Birthday = string.IsNullOrEmpty(request.Birthday) ? null : DateOnly.Parse(request.Birthday);
        guest.Gender = request.Gender;
        guest.Nationality = request.Nationality;
        guest.Instagram = request.Instagram;
        guest.FacebookUrl = request.FacebookUrl;
        guest.CompanyName = request.CompanyName;
        guest.Position = request.Position;
        guest.Address = request.Address;
        guest.MembershipCode = request.MembershipCode;
        guest.IsBlocked = request.IsBlocked;
        guest.BlockReason = request.BlockReason;

        await _db.SaveChangesAsync();
        return NoContent();
    }

    [HttpDelete("{id:guid}")]
    [Authorize(Policy = "OutletManagerUp")]
    public async Task<IActionResult> Delete(Guid id)
    {
        var guest = await _db.Guests.FindAsync(id);
        if (guest == null) return NotFound();

        _db.Guests.Remove(guest);
        await _db.SaveChangesAsync();
        return NoContent();
    }

    // ── Notes CRUD ──

    [HttpGet("{id:guid}/notes")]
    public async Task<IActionResult> GetNotes(Guid id)
    {
        var guest = await _db.Guests.FindAsync(id);
        if (guest == null) return NotFound();

        var notes = await _db.GuestNotes
            .Where(n => n.GuestId == id)
            .OrderByDescending(n => n.CreatedAt)
            .Select(n => new
            {
                n.Id,
                n.Note,
                n.IsInternal,
                n.CreatedBy,
                n.CreatedAt,
            })
            .ToListAsync();

        return Ok(notes);
    }

    [HttpPost("{id:guid}/notes")]
    public async Task<IActionResult> AddNote(Guid id, [FromBody] AddGuestNoteRequest request)
    {
        var guest = await _db.Guests.FindAsync(id);
        if (guest == null) return NotFound();

        var note = new GuestNote
        {
            Id = Guid.NewGuid(),
            GuestId = id,
            Note = request.Note.Trim(),
            IsInternal = request.IsInternal,
            CreatedBy = _currentUser.UserId ?? Guid.Empty,
        };
        _db.GuestNotes.Add(note);
        await _db.SaveChangesAsync();

        return CreatedAtAction(nameof(GetNotes), new { id }, new { note.Id });
    }

    [HttpDelete("{guestId:guid}/notes/{noteId:guid}")]
    public async Task<IActionResult> DeleteNote(Guid guestId, Guid noteId)
    {
        var note = await _db.GuestNotes.FirstOrDefaultAsync(n => n.Id == noteId && n.GuestId == guestId);
        if (note == null) return NotFound();

        _db.GuestNotes.Remove(note);
        await _db.SaveChangesAsync();
        return NoContent();
    }

    // ── Blacklist Toggle ──

    [HttpPatch("{id:guid}/blacklist")]
    public async Task<IActionResult> ToggleBlacklist(Guid id, [FromBody] BlacklistRequest request)
    {
        var guest = await _db.Guests.FindAsync(id);
        if (guest == null) return NotFound();

        guest.IsBlocked = request.IsBlocked;
        guest.BlockReason = request.IsBlocked ? request.Reason : null;

        await _db.SaveChangesAsync();
        return Ok(new { id = guest.Id, isBlocked = guest.IsBlocked });
    }

    // ── Birthdays ──

    [HttpGet("birthdays")]
    public async Task<IActionResult> GetBirthdays([FromQuery] int month)
    {
        if (month < 1 || month > 12) return BadRequest(new { message = "Month must be 1-12" });

        var guests = await _db.Guests
            .Where(g => g.Birthday.HasValue && g.Birthday.Value.Month == month)
            .OrderBy(g => g.Birthday!.Value.Day)
            .Select(g => new
            {
                g.Id,
                g.Name,
                g.Phone,
                g.Email,
                Birthday = g.Birthday!.Value.ToString("yyyy-MM-dd"),
                Day = g.Birthday!.Value.Day,
                g.VipStatus,
                g.VisitCount,
                g.IsBlocked,
            })
            .ToListAsync();

        return Ok(guests);
    }

    // ── Reviews CRUD ──

    [HttpGet("{id:guid}/reviews")]
    public async Task<IActionResult> GetReviews(Guid id)
    {
        var guest = await _db.Guests.FindAsync(id);
        if (guest == null) return NotFound();

        var reviews = await _db.GuestReviews
            .Where(r => r.GuestId == id)
            .OrderByDescending(r => r.CreatedAt)
            .Select(r => new
            {
                r.Id,
                r.ReservationId,
                r.Rating,
                r.Comment,
                r.CreatedBy,
                r.CreatedAt,
            })
            .ToListAsync();

        return Ok(reviews);
    }

    [HttpPost("{id:guid}/reviews")]
    public async Task<IActionResult> AddReview(Guid id, [FromBody] AddGuestReviewRequest request)
    {
        var guest = await _db.Guests.FindAsync(id);
        if (guest == null) return NotFound();

        if (request.Rating < 1 || request.Rating > 5)
            return BadRequest(new { message = "Rating must be between 1 and 5" });

        var review = new GuestReview
        {
            Id = Guid.NewGuid(),
            GuestId = id,
            ReservationId = request.ReservationId,
            Rating = request.Rating,
            Comment = request.Comment?.Trim(),
            CreatedBy = _currentUser.UserId ?? Guid.Empty,
        };
        _db.GuestReviews.Add(review);
        await _db.SaveChangesAsync();

        return CreatedAtAction(nameof(GetReviews), new { id }, new { review.Id });
    }

    [HttpDelete("{guestId:guid}/reviews/{reviewId:guid}")]
    public async Task<IActionResult> DeleteReview(Guid guestId, Guid reviewId)
    {
        var review = await _db.GuestReviews.FirstOrDefaultAsync(r => r.Id == reviewId && r.GuestId == guestId);
        if (review == null) return NotFound();

        _db.GuestReviews.Remove(review);
        await _db.SaveChangesAsync();
        return NoContent();
    }

    // ── Activity Log ──

    [HttpGet("{id:guid}/activity")]
    public async Task<IActionResult> GetActivity(Guid id, [FromQuery] int page = 1, [FromQuery] int pageSize = 20)
    {
        var guest = await _db.Guests.FindAsync(id);
        if (guest == null) return NotFound();

        // Get reservation status changes for this guest
        var statusLogs = await _db.ReservationStatusLogs
            .Include(l => l.Reservation)
            .Where(l => l.Reservation.GuestId == id)
            .OrderByDescending(l => l.ChangedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(l => new
            {
                l.Id,
                type = "status_change",
                l.ReservationId,
                confirmationCode = l.Reservation.ConfirmationCode,
                fromStatus = l.FromStatus.ToString(),
                toStatus = l.ToStatus.ToString(),
                notes = l.Reason,
                l.ChangedBy,
                timestamp = l.ChangedAt,
            })
            .ToListAsync();

        var total = await _db.ReservationStatusLogs
            .Where(l => l.Reservation.GuestId == id)
            .CountAsync();

        return Ok(new { data = statusLogs, total, page, pageSize });
    }
}
