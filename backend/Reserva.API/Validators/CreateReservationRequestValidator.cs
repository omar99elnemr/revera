using FluentValidation;
using Reserva.Application.DTOs.Reservations;

namespace Reserva.API.Validators;

public class CreateReservationRequestValidator : AbstractValidator<CreateReservationRequest>
{
    public CreateReservationRequestValidator()
    {
        RuleFor(x => x.OutletId).NotEmpty();
        RuleFor(x => x.PartySize).InclusiveBetween(1, 50);
        RuleFor(x => x.ReservationStart).GreaterThan(DateTimeOffset.UtcNow.AddMinutes(-5))
            .WithMessage("Reservation start must be in the future");
        RuleFor(x => x.Source).NotEmpty().MaximumLength(20);
    }
}
