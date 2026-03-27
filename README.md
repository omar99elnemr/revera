# RESERVA

Enterprise-grade restaurant reservation management platform for multi-brand hospitality groups.

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18 + TypeScript + Vite + TailwindCSS + shadcn/ui |
| Backend | ASP.NET Core 8 Web API |
| Database | PostgreSQL 16 |
| Real-time | SignalR (WebSockets) |
| Canvas | Konva.js |
| Auth | JWT + Refresh Tokens |

## Repository Structure

```
Reserva/
├── frontend/          # React SPA
├── backend/           # ASP.NET Core 8 solution
├── database/          # Seed data and migration scripts
├── installer/         # Windows installer (Inno Setup)
└── .github/           # CI/CD workflows
```

## Prerequisites

- .NET 8 SDK
- Node.js 20 LTS
- PostgreSQL 16

## Getting Started

### Backend

```bash
cd backend
dotnet restore
dotnet run --project Reserva.API
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

## Configuration

The backend expects the following environment variables:

- `ConnectionStrings__DefaultConnection` — PostgreSQL connection string
- `Jwt__SecretKey` — 256-bit secret for JWT signing
- `Jwt__Issuer` — Token issuer (default: `reserva.local`)
- `Jwt__Audience` — Token audience (default: `reserva.local`)

## License

Proprietary — Confidential
