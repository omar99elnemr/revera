using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Reserva.Application.Interfaces;
using Reserva.Domain.Entities;
using Reserva.Domain.Enums;
using Reserva.Infrastructure.Persistence;
using System.Globalization;
using System.Text.RegularExpressions;

namespace Reserva.API.Controllers;

[ApiController]
[Route("api/import")]
[Authorize(Policy = "HostessUp")]
public class ImportController : ControllerBase
{
    private readonly ReservaDbContext _db;
    private readonly ICurrentUserService _currentUser;

    public ImportController(ReservaDbContext db, ICurrentUserService currentUser)
    {
        _db = db;
        _currentUser = currentUser;
    }

    /// <summary>
    /// Download a CSV template for guest import.
    /// </summary>
    [HttpGet("template")]
    public IActionResult DownloadTemplate()
    {
        var headers = new[]
        {
            "name", "phone", "phone_country_code", "email", "vip_status", "seating_preference",
            "birthday", "gender", "nationality", "company_name", "position", "address",
            "instagram", "facebook_url", "preferred_language", "tags", "dietary_restrictions", "notes"
        };

        var csv = string.Join(",", headers) + "\n";
        csv += "\"John Doe\",\"1234567890\",\"+20\",\"john@example.com\",\"Regular\",\"Window\",\"1990-05-15\",\"Male\",\"Egyptian\",\"Acme Corp\",\"Manager\",\"123 Main St\",\"@johndoe\",\"https://facebook.com/johndoe\",\"en\",\"VIP;Corporate\",\"Vegetarian;Gluten-Free\",\"Prefers quiet tables\"\n";

        var bytes = System.Text.Encoding.UTF8.GetPreamble().Concat(System.Text.Encoding.UTF8.GetBytes(csv)).ToArray();
        return File(bytes, "text/csv", "guests_import_template.csv");
    }

    /// <summary>
    /// Import guests from uploaded CSV file.
    /// </summary>
    [HttpPost("contacts")]
    public async Task<IActionResult> ImportContacts(IFormFile file)
    {
        if (file == null || file.Length == 0)
            return BadRequest(new ImportResult { Message = "No file uploaded", TotalRows = 0, Successful = 0, Skipped = 0, Failed = 0, Errors = new List<string> { "No file provided" } });

        var ext = Path.GetExtension(file.FileName).ToLowerInvariant();
        if (ext != ".csv" && ext != ".xlsx" && ext != ".xls")
            return BadRequest(new ImportResult { Message = "Unsupported file type", TotalRows = 0, Successful = 0, Skipped = 0, Failed = 0, Errors = new List<string> { "Only .csv, .xlsx, and .xls files are supported" } });

        var result = new ImportResult { Message = "Import completed" };
        var rejectedRows = new List<Dictionary<string, string>>();

        try
        {
            var rows = await ParseFileAsync(file);
            result.TotalRows = rows.Count;

            foreach (var row in rows)
            {
                var (success, error, isUpdate) = await ProcessRowAsync(row);
                if (success)
                {
                    result.Successful++;
                    if (isUpdate)
                        result.Errors.Add($"Updated existing guest: {row.GetValueOrDefault("name", "")}");
                }
                else if (error?.Contains("already exists") == true)
                {
                    result.Skipped++;
                    result.Errors.Add(error);
                }
                else
                {
                    result.Failed++;
                    result.Errors.Add(error ?? "Unknown error");
                    var rejected = new Dictionary<string, string>(row) { ["reason"] = error ?? "Unknown error" };
                    rejectedRows.Add(rejected);
                }
            }

            if (rejectedRows.Count > 0)
                result.RejectedRows = rejectedRows;

            await _db.SaveChangesAsync();
        }
        catch (Exception ex)
        {
            return BadRequest(new ImportResult
            {
                Message = "Import failed",
                TotalRows = 0,
                Successful = 0,
                Skipped = 0,
                Failed = 0,
                Errors = new List<string> { ex.Message }
            });
        }

        return Ok(result);
    }

    /// <summary>
    /// Download admin CSV template (includes branch/outlet fields).
    /// </summary>
    [HttpGet("admin/template")]
    [Authorize(Policy = "AdminOnly")]
    public IActionResult DownloadAdminTemplate()
    {
        var headers = new[]
        {
            "name", "phone", "phone_country_code", "email", "vip_status", "seating_preference",
            "birthday", "gender", "nationality", "company_name", "position", "address",
            "instagram", "facebook_url", "preferred_language", "tags", "dietary_restrictions", "notes"
        };

        var csv = string.Join(",", headers) + "\n";
        csv += "\"John Doe\",\"1234567890\",\"+20\",\"john@example.com\",\"Regular\",\"Window\",\"1990-05-15\",\"Male\",\"Egyptian\",\"Acme Corp\",\"Manager\",\"123 Main St\",\"@johndoe\",\"https://facebook.com/johndoe\",\"en\",\"VIP;Corporate\",\"Vegetarian;Gluten-Free\",\"Prefers quiet tables\"\n";

        var bytes = System.Text.Encoding.UTF8.GetPreamble().Concat(System.Text.Encoding.UTF8.GetBytes(csv)).ToArray();
        return File(bytes, "text/csv", "admin_guests_import_template.csv");
    }

    /// <summary>
    /// Admin import guests from uploaded CSV file.
    /// </summary>
    [HttpPost("admin/contacts")]
    [Authorize(Policy = "AdminOnly")]
    public async Task<IActionResult> AdminImportContacts(IFormFile file)
    {
        // Admin import uses same logic as regular import
        return await ImportContacts(file);
    }

    // ─────────────────────────────────────────────────────────────
    // Private helpers
    // ─────────────────────────────────────────────────────────────

    private async Task<List<Dictionary<string, string>>> ParseFileAsync(IFormFile file)
    {
        var rows = new List<Dictionary<string, string>>();

        using var stream = new StreamReader(file.OpenReadStream());
        var headerLine = await stream.ReadLineAsync();
        if (string.IsNullOrWhiteSpace(headerLine))
            return rows;

        var headers = ParseCsvLine(headerLine);

        while (!stream.EndOfStream)
        {
            var line = await stream.ReadLineAsync();
            if (string.IsNullOrWhiteSpace(line)) continue;

            var values = ParseCsvLine(line);
            var row = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);

            for (int i = 0; i < headers.Count && i < values.Count; i++)
            {
                row[headers[i].Trim().ToLowerInvariant()] = values[i].Trim();
            }

            rows.Add(row);
        }

        return rows;
    }

    private List<string> ParseCsvLine(string line)
    {
        var values = new List<string>();
        var regex = new Regex(",(?=(?:[^\"]*\"[^\"]*\")*[^\"]*$)");
        var parts = regex.Split(line);

        foreach (var part in parts)
        {
            var val = part.Trim();
            if (val.StartsWith("\"") && val.EndsWith("\""))
                val = val[1..^1].Replace("\"\"", "\"");
            values.Add(val);
        }

        return values;
    }

    private async Task<(bool success, string? error, bool isUpdate)> ProcessRowAsync(Dictionary<string, string> row)
    {
        var name = row.GetValueOrDefault("name", "").Trim();
        var phone = row.GetValueOrDefault("phone", "").Trim();
        var phoneCountryCode = row.GetValueOrDefault("phone_country_code", "").Trim();
        var email = row.GetValueOrDefault("email", "").Trim();

        // Validation
        if (string.IsNullOrEmpty(name))
            return (false, $"Missing required field: name", false);

        if (string.IsNullOrEmpty(phone) && string.IsNullOrEmpty(email))
            return (false, $"Missing required field: phone or email for '{name}'", false);

        // Normalize phone
        var normalizedPhone = NormalizePhone(phone);
        if (!string.IsNullOrEmpty(phone) && normalizedPhone.Length < 7)
            return (false, $"Invalid phone format for '{name}': {phone}", false);

        // Check for existing guest by phone or email
        Guest? existing = null;
        if (!string.IsNullOrEmpty(normalizedPhone))
        {
            existing = await _db.Guests.FirstOrDefaultAsync(g => g.Phone != null && g.Phone.Contains(normalizedPhone));
        }
        if (existing == null && !string.IsNullOrEmpty(email))
        {
            existing = await _db.Guests.FirstOrDefaultAsync(g => g.Email != null && g.Email.ToLower() == email.ToLower());
        }

        if (existing != null)
        {
            // Update existing guest with any new non-empty values
            var hasChanges = false;

            if (!string.IsNullOrEmpty(email) && existing.Email != email)
            {
                existing.Email = email;
                hasChanges = true;
            }
            if (!string.IsNullOrEmpty(phoneCountryCode) && existing.PhoneCountryCode != phoneCountryCode)
            {
                existing.PhoneCountryCode = phoneCountryCode;
                hasChanges = true;
            }

            // Update optional fields if provided
            hasChanges |= TryUpdateField(row, "company_name", val => existing.CompanyName = val, existing.CompanyName);
            hasChanges |= TryUpdateField(row, "position", val => existing.Position = val, existing.Position);
            hasChanges |= TryUpdateField(row, "address", val => existing.Address = val, existing.Address);
            hasChanges |= TryUpdateField(row, "instagram", val => existing.Instagram = val, existing.Instagram);
            hasChanges |= TryUpdateField(row, "facebook_url", val => existing.FacebookUrl = val, existing.FacebookUrl);
            hasChanges |= TryUpdateField(row, "preferred_language", val => existing.PreferredLanguage = val, existing.PreferredLanguage);
            hasChanges |= TryUpdateField(row, "nationality", val => existing.Nationality = val, existing.Nationality);

            if (!hasChanges)
                return (false, $"Guest '{name}' already exists (no changes)", false);

            existing.UpdatedAt = DateTimeOffset.UtcNow;
            return (true, null, true);
        }

        // Create new guest
        var guest = new Guest
        {
            Id = Guid.NewGuid(),
            Name = name,
            Phone = !string.IsNullOrEmpty(normalizedPhone) ? normalizedPhone : null,
            PhoneCountryCode = !string.IsNullOrEmpty(phoneCountryCode) ? phoneCountryCode : "+20",
            Email = !string.IsNullOrEmpty(email) ? email : null,
            VipStatus = ParseEnum<VipStatus>(row.GetValueOrDefault("vip_status", ""), VipStatus.None),
            SeatingPreference = ParseEnum<SeatingPreference>(row.GetValueOrDefault("seating_preference", ""), SeatingPreference.NoPreference),
            Birthday = ParseDate(row.GetValueOrDefault("birthday", "")),
            Gender = row.GetValueOrDefault("gender", ""),
            Nationality = row.GetValueOrDefault("nationality", ""),
            CompanyName = row.GetValueOrDefault("company_name", ""),
            Position = row.GetValueOrDefault("position", ""),
            Address = row.GetValueOrDefault("address", ""),
            Instagram = row.GetValueOrDefault("instagram", ""),
            FacebookUrl = row.GetValueOrDefault("facebook_url", ""),
            PreferredLanguage = row.GetValueOrDefault("preferred_language", "en"),
            IsBlocked = false,
            VisitCount = 0,
            NoShowCount = 0,
            CancellationCount = 0,
            CreatedAt = DateTimeOffset.UtcNow,
        };

        _db.Guests.Add(guest);

        // Process tags
        var tagsStr = row.GetValueOrDefault("tags", "");
        if (!string.IsNullOrEmpty(tagsStr))
        {
            var tags = tagsStr.Split(new[] { ';', ',' }, StringSplitOptions.RemoveEmptyEntries);
            foreach (var tag in tags)
            {
                _db.GuestTags.Add(new GuestTag
                {
                    Id = Guid.NewGuid(),
                    GuestId = guest.Id,
                    Tag = tag.Trim(),
                });
            }
        }

        // Process dietary restrictions
        var dietaryStr = row.GetValueOrDefault("dietary_restrictions", "");
        if (!string.IsNullOrEmpty(dietaryStr))
        {
            var restrictions = dietaryStr.Split(new[] { ';', ',' }, StringSplitOptions.RemoveEmptyEntries);
            foreach (var restriction in restrictions)
            {
                _db.Set<GuestDietary>().Add(new GuestDietary
                {
                    Id = Guid.NewGuid(),
                    GuestId = guest.Id,
                    Restriction = restriction.Trim(),
                });
            }
        }

        // Process notes
        var notesStr = row.GetValueOrDefault("notes", "");
        if (!string.IsNullOrEmpty(notesStr))
        {
            _db.GuestNotes.Add(new GuestNote
            {
                Id = Guid.NewGuid(),
                GuestId = guest.Id,
                Note = notesStr,
                IsInternal = true,
                CreatedAt = DateTimeOffset.UtcNow,
                CreatedBy = _currentUser.UserId ?? Guid.Empty,
            });
        }

        return (true, null, false);
    }

    private static string NormalizePhone(string phone)
    {
        if (string.IsNullOrEmpty(phone)) return "";
        return new string(phone.Where(char.IsDigit).ToArray());
    }

    private static T ParseEnum<T>(string value, T defaultValue) where T : struct, Enum
    {
        if (string.IsNullOrEmpty(value)) return defaultValue;
        return Enum.TryParse<T>(value, true, out var result) ? result : defaultValue;
    }

    private static DateOnly? ParseDate(string value)
    {
        if (string.IsNullOrEmpty(value)) return null;
        var formats = new[] { "yyyy-MM-dd", "dd/MM/yyyy", "MM/dd/yyyy", "dd-MM-yyyy" };
        foreach (var fmt in formats)
        {
            if (DateOnly.TryParseExact(value, fmt, CultureInfo.InvariantCulture, DateTimeStyles.None, out var date))
                return date;
        }
        return null;
    }

    private static bool TryUpdateField(Dictionary<string, string> row, string key, Action<string> setter, string? currentValue)
    {
        var newValue = row.GetValueOrDefault(key, "").Trim();
        if (!string.IsNullOrEmpty(newValue) && newValue != currentValue)
        {
            setter(newValue);
            return true;
        }
        return false;
    }
}

// ─────────────────────────────────────────────────────────────
// Response DTO
// ─────────────────────────────────────────────────────────────
public class ImportResult
{
    public string Message { get; set; } = "";
    public int TotalRows { get; set; }
    public int Successful { get; set; }
    public int Skipped { get; set; }
    public int Failed { get; set; }
    public List<string> Errors { get; set; } = new();
    public List<Dictionary<string, string>>? RejectedRows { get; set; }
}
