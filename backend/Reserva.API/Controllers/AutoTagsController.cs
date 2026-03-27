using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Reserva.Application.Interfaces;

namespace Reserva.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class AutoTagsController : ControllerBase
{
    private readonly IGuestAutoTagService _autoTagService;

    public AutoTagsController(IGuestAutoTagService autoTagService) => _autoTagService = autoTagService;

    [HttpGet("rules")]
    public async Task<IActionResult> GetRules()
    {
        var rules = await _autoTagService.GetRulesAsync();
        return Ok(rules);
    }

    [HttpPost("rules")]
    [Authorize(Roles = "Admin,FBManager")]
    public async Task<IActionResult> UpsertRule([FromBody] AutoTagRuleDto dto)
    {
        var rule = new AutoTagRule
        {
            Id = dto.Id ?? Guid.Empty,
            TagName = dto.TagName,
            ConditionType = dto.ConditionType,
            Operator = dto.Operator,
            Threshold = dto.Threshold,
            IsActive = dto.IsActive,
        };

        var result = await _autoTagService.UpsertRuleAsync(rule);
        return Ok(result);
    }

    [HttpDelete("rules/{id}")]
    [Authorize(Roles = "Admin,FBManager")]
    public async Task<IActionResult> DeleteRule(Guid id)
    {
        await _autoTagService.DeleteRuleAsync(id);
        return NoContent();
    }

    [HttpPost("evaluate")]
    [Authorize(Roles = "Admin,FBManager")]
    public async Task<IActionResult> RunEvaluation([FromBody] EvaluateRequest? request)
    {
        await _autoTagService.EvaluateAllGuestsAsync(request?.OutletId);
        return Ok(new { message = "Auto-tag evaluation completed" });
    }
}

public class AutoTagRuleDto
{
    public Guid? Id { get; set; }
    public string TagName { get; set; } = string.Empty;
    public string ConditionType { get; set; } = string.Empty;
    public string Operator { get; set; } = ">=";
    public decimal Threshold { get; set; }
    public bool IsActive { get; set; } = true;
}

public class EvaluateRequest
{
    public Guid? OutletId { get; set; }
}
