using FluentValidation;
using Reserva.Application.DTOs.Tables;

namespace Reserva.API.Validators;

public class CreateTableRequestValidator : AbstractValidator<CreateTableRequest>
{
    public CreateTableRequestValidator()
    {
        RuleFor(x => x.FloorId).NotEmpty();
        RuleFor(x => x.OutletId).NotEmpty();
        RuleFor(x => x.TableNumber).NotEmpty().MaximumLength(20);
        RuleFor(x => x.Capacity).InclusiveBetween(1, 30);
        RuleFor(x => x.MinCapacity).InclusiveBetween(1, 30)
            .LessThanOrEqualTo(x => x.Capacity).WithMessage("MinCapacity must be <= Capacity");
    }
}
