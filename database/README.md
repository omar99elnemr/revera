# Database

## Overview

RESERVA uses **PostgreSQL 16** as its primary database. Entity Framework Core manages schema migrations.

## Setup

1. Install PostgreSQL 16
2. Create a database named `reserva`:
   ```sql
   CREATE DATABASE reserva;
   ```
3. Update the connection string in `backend/Reserva.API/appsettings.json`
4. Run migrations:
   ```bash
   cd backend
   dotnet ef database update --project Reserva.Infrastructure --startup-project Reserva.API
   ```

## Seed Data

The `DataSeeder` runs automatically in Development mode and creates:
- 5 roles (Admin, FBManager, OutletManager, Hostess, GateChecker)
- 1 admin user (admin@reserva.local / Admin@123)
- 1 demo company, brand, and outlet (Cairo)
- 8 demo tables on 1 floor
- 7-day outlet hours
- Default turnover matrix (1-2 pax: 60min, 3-4: 75min, 5-6: 90min, 7-10: 120min)
- Egyptian national holidays 2025-2026 as blackout dates

## Migrations

```bash
# Add a new migration
dotnet ef migrations add <MigrationName> --project Reserva.Infrastructure --startup-project Reserva.API --output-dir Persistence/Migrations

# Apply migrations
dotnet ef database update --project Reserva.Infrastructure --startup-project Reserva.API

# Revert last migration
dotnet ef migrations remove --project Reserva.Infrastructure --startup-project Reserva.API
```
