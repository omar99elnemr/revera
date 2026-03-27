using FluentValidation;
using Reserva.Application.DTOs.Waitlist;

namespace Reserva.API.Validators;

public class CreateWaitlistRequestValidator : AbstractValidator<CreateWaitlistRequest>
{
    public CreateWaitlistRequestValidator()
    {
        RuleFor(x => x.OutletId).NotEmpty();
        RuleFor(x => x.PartySize).InclusiveBetween(1, 50);
        RuleFor(x => x.GuestName).MaximumLength(200);
        RuleFor(x => x.GuestPhone).MaximumLength(20);
    }
}
