using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Reserva.Application.DTOs.Outlets;
using Reserva.Domain.Entities;
using Reserva.Infrastructure.Persistence;

namespace Reserva.API.Controllers;

[ApiController]
[Route("api/outlets")]
[Authorize(Policy = "HostessUp")]
public class OutletsController : ControllerBase
{
    private readonly ReservaDbContext _db;

    public OutletsController(ReservaDbContext db)
    {
        _db = db;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var outlets = await _db.Outlets
            .Include(o => o.Brand)
            .Where(o => o.IsActive)
            .OrderBy(o => o.Name)
            .Select(o => new OutletDto
            {
                Id = o.Id,
                BrandId = o.BrandId,
                Name = o.Name,
                Address = o.Address,
                Phone = o.Phone,
                Timezone = o.Timezone,
                OpenTime = o.OpenTime.ToString("HH:mm"),
                CloseTime = o.CloseTime.ToString("HH:mm"),
                SlotDurationMin = o.SlotDurationMin,
                BufferMin = o.BufferMin,
                MaxCoversPerSlot = o.MaxCoversPerSlot,
                LargePartyThreshold = o.LargePartyThreshold,
                LargePartyWeight = o.LargePartyWeight,
                IsActive = o.IsActive,
                Slug = o.Slug,
                Description = o.Description,
                CoverImageUrl = o.CoverImageUrl,
                AutoConfirmOnline = o.AutoConfirmOnline,
                GalleryImages = o.GalleryImages,
                CuisineType = o.CuisineType,
                DressCode = o.DressCode,
                Website = o.Website,
                AdvanceBookingDays = o.AdvanceBookingDays,
            })
            .ToListAsync();

        return Ok(outlets);
    }

    [HttpGet("{id:guid}")]
    public async Task<IActionResult> GetById(Guid id)
    {
        var outlet = await _db.Outlets
            .Include(o => o.Brand)
            .FirstOrDefaultAsync(o => o.Id == id);

        if (outlet == null) return NotFound();

        return Ok(new OutletDto
        {
            Id = outlet.Id,
            BrandId = outlet.BrandId,
            Name = outlet.Name,
            Address = outlet.Address,
            Phone = outlet.Phone,
            Timezone = outlet.Timezone,
            OpenTime = outlet.OpenTime.ToString("HH:mm"),
            CloseTime = outlet.CloseTime.ToString("HH:mm"),
            SlotDurationMin = outlet.SlotDurationMin,
            BufferMin = outlet.BufferMin,
            MaxCoversPerSlot = outlet.MaxCoversPerSlot,
            LargePartyThreshold = outlet.LargePartyThreshold,
            LargePartyWeight = outlet.LargePartyWeight,
            IsActive = outlet.IsActive,
            Slug = outlet.Slug,
            Description = outlet.Description,
            CoverImageUrl = outlet.CoverImageUrl,
            AutoConfirmOnline = outlet.AutoConfirmOnline,
            GalleryImages = outlet.GalleryImages,
            CuisineType = outlet.CuisineType,
            DressCode = outlet.DressCode,
            Website = outlet.Website,
            AdvanceBookingDays = outlet.AdvanceBookingDays,
        });
    }

    [HttpPost]
    [Authorize(Policy = "ManagerUp")]
    public async Task<IActionResult> Create([FromBody] CreateOutletRequest request)
    {
        var brand = await _db.Brands.FindAsync(request.BrandId);
        if (brand == null) return BadRequest(new { message = "Brand not found" });

        var outlet = new Outlet
        {
            BrandId = request.BrandId,
            Name = request.Name.Trim(),
            Address = request.Address?.Trim(),
            Phone = request.Phone?.Trim(),
            Timezone = request.Timezone,
            OpenTime = TimeOnly.Parse(request.OpenTime),
            CloseTime = TimeOnly.Parse(request.CloseTime),
            SlotDurationMin = request.SlotDurationMin,
            BufferMin = request.BufferMin,
            MaxCoversPerSlot = request.MaxCoversPerSlot,
            LargePartyThreshold = request.LargePartyThreshold,
            LargePartyWeight = request.LargePartyWeight,
            IsActive = true,
            Slug = request.Slug?.Trim(),
            Description = request.Description?.Trim(),
            CoverImageUrl = request.CoverImageUrl?.Trim(),
            AutoConfirmOnline = request.AutoConfirmOnline,
            GalleryImages = request.GalleryImages ?? new(),
            CuisineType = request.CuisineType?.Trim(),
            DressCode = request.DressCode?.Trim(),
            Website = request.Website?.Trim(),
            AdvanceBookingDays = request.AdvanceBookingDays,
        };

        _db.Outlets.Add(outlet);
        await _db.SaveChangesAsync();

        return CreatedAtAction(nameof(GetById), new { id = outlet.Id }, new OutletDto
        {
            Id = outlet.Id,
            BrandId = outlet.BrandId,
            Name = outlet.Name,
            Address = outlet.Address,
            Phone = outlet.Phone,
            Timezone = outlet.Timezone,
            OpenTime = outlet.OpenTime.ToString("HH:mm"),
            CloseTime = outlet.CloseTime.ToString("HH:mm"),
            SlotDurationMin = outlet.SlotDurationMin,
            BufferMin = outlet.BufferMin,
            MaxCoversPerSlot = outlet.MaxCoversPerSlot,
            LargePartyThreshold = outlet.LargePartyThreshold,
            LargePartyWeight = outlet.LargePartyWeight,
            IsActive = outlet.IsActive,
            Slug = outlet.Slug,
            Description = outlet.Description,
            CoverImageUrl = outlet.CoverImageUrl,
            AutoConfirmOnline = outlet.AutoConfirmOnline,
            GalleryImages = outlet.GalleryImages,
            CuisineType = outlet.CuisineType,
            DressCode = outlet.DressCode,
            Website = outlet.Website,
            AdvanceBookingDays = outlet.AdvanceBookingDays,
        });
    }

    [HttpPut("{id:guid}")]
    [Authorize(Policy = "OutletManagerUp")]
    public async Task<IActionResult> Update(Guid id, [FromBody] UpdateOutletRequest request)
    {
        var outlet = await _db.Outlets.FindAsync(id);
        if (outlet == null) return NotFound();

        outlet.Name = request.Name;
        outlet.Address = request.Address;
        outlet.Phone = request.Phone;
        outlet.OpenTime = TimeOnly.Parse(request.OpenTime);
        outlet.CloseTime = TimeOnly.Parse(request.CloseTime);
        outlet.SlotDurationMin = request.SlotDurationMin;
        outlet.BufferMin = request.BufferMin;
        outlet.MaxCoversPerSlot = request.MaxCoversPerSlot;
        outlet.LargePartyThreshold = request.LargePartyThreshold;
        outlet.LargePartyWeight = request.LargePartyWeight;
        outlet.IsActive = request.IsActive;
        outlet.Slug = request.Slug?.Trim();
        outlet.Description = request.Description?.Trim();
        outlet.CoverImageUrl = request.CoverImageUrl?.Trim();
        outlet.AutoConfirmOnline = request.AutoConfirmOnline;
        if (request.GalleryImages != null) outlet.GalleryImages = request.GalleryImages;
        outlet.CuisineType = request.CuisineType?.Trim();
        outlet.DressCode = request.DressCode?.Trim();
        outlet.Website = request.Website?.Trim();
        outlet.AdvanceBookingDays = request.AdvanceBookingDays;

        await _db.SaveChangesAsync();
        return NoContent();
    }

    [HttpGet("{id:guid}/turnover-matrix")]
    public async Task<IActionResult> GetTurnoverMatrix(Guid id)
    {
        var outlet = await _db.Outlets.FindAsync(id);
        if (outlet == null) return NotFound();

        var matrix = await _db.TurnoverMatrices
            .Where(t => t.OutletId == id)
            .OrderBy(t => t.MinPartySize)
            .Select(t => new
            {
                t.MinPartySize,
                t.MaxPartySize,
                t.DurationMin,
            })
            .ToListAsync();

        return Ok(matrix);
    }

    [HttpPut("{id:guid}/turnover-matrix")]
    [Authorize(Policy = "OutletManagerUp")]
    public async Task<IActionResult> UpdateTurnoverMatrix(Guid id, [FromBody] List<TurnoverMatrixEntry> entries)
    {
        var outlet = await _db.Outlets.FindAsync(id);
        if (outlet == null) return NotFound();

        var existing = await _db.TurnoverMatrices.Where(t => t.OutletId == id).ToListAsync();
        _db.TurnoverMatrices.RemoveRange(existing);

        foreach (var entry in entries)
        {
            _db.TurnoverMatrices.Add(new TurnoverMatrix
            {
                OutletId = id,
                MinPartySize = entry.MinPartySize,
                MaxPartySize = entry.MaxPartySize,
                DurationMin = entry.DurationMin,
            });
        }

        await _db.SaveChangesAsync();
        return NoContent();
    }

    [HttpDelete("{id:guid}")]
    [Authorize(Policy = "ManagerUp")]
    public async Task<IActionResult> Delete(Guid id)
    {
        var outlet = await _db.Outlets.FindAsync(id);
        if (outlet == null) return NotFound();

        outlet.IsActive = false;
        await _db.SaveChangesAsync();
        return NoContent();
    }

    public class TurnoverMatrixEntry
    {
        public int MinPartySize { get; set; }
        public int MaxPartySize { get; set; }
        public int DurationMin { get; set; }
    }
}
