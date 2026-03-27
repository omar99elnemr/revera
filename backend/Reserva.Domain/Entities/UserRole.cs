namespace Reserva.Domain.Entities;

public class UserRole
{
    public Guid Id { get; set; }
    public Guid UserId { get; set; }
    public Guid RoleId { get; set; }
    public Guid? BrandId { get; set; }
    public Guid? OutletId { get; set; }

    public User User { get; set; } = null!;
    public Role Role { get; set; } = null!;
    public Brand? Brand { get; set; }
    public Outlet? Outlet { get; set; }
}
