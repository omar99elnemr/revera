# ADDRez — Comprehensive Application Documentation

> **Restaurant Reservation & Guest Management Platform**

---

## Table of Contents

1. [Overview](#1-overview)
2. [Tech Stack](#2-tech-stack)
3. [Project Structure](#3-project-structure)
4. [Backend — Data Model](#4-backend--data-model)
5. [Backend — Enums](#5-backend--enums)
6. [Backend — Database & Multi-Tenancy](#6-backend--database--multi-tenancy)
7. [Backend — Authentication & Authorization](#7-backend--authentication--authorization)
8. [Backend — Middleware](#8-backend--middleware)
9. [Backend — API Controllers](#9-backend--api-controllers)
10. [Backend — Services](#10-backend--services)
11. [Backend — Real-Time (SignalR)](#11-backend--real-time-signalr)
12. [Backend — Seed Data](#12-backend--seed-data)
13. [Frontend — Architecture](#13-frontend--architecture)
14. [Frontend — Router & Navigation](#14-frontend--router--navigation)
15. [Frontend — Stores](#15-frontend--stores)
16. [Frontend — API Service Layer](#16-frontend--api-service-layer)
17. [Frontend — Pages & Views](#17-frontend--pages--views)
18. [Frontend — TypeScript Types](#18-frontend--typescript-types)
19. [Public Booking Flow](#19-public-booking-flow)
20. [Permission Matrix](#20-permission-matrix)

---

## 1. Overview

ADDRez is a full-stack **multi-tenant, multi-venue, multi-outlet** restaurant reservation and guest management platform. Key features:

- **Reservation Management** — Full lifecycle: Pending → Confirmed → CheckedIn → Seated → CheckedOut
- **Floor Plan Editor** — Visual drag-and-drop canvas for layouts with tables and landmarks
- **CRM** — Customer profiles with categories, tags, notes, visit/spend tracking, blacklisting, birthday calendar
- **Time Slot Management** — Configurable booking windows per outlet with capacity limits and deposit rules
- **Campaign Engine** — Email/SMS campaigns targeted by audience with send tracking
- **Reports & Analytics** — KPIs, trends, customer frequency, revenue, CSV/Excel export
- **Gate Checker** — QR code / confirmation code lookup for venue entrance check-in
- **Public Booking** — Customer-facing reservation form with outlet browsing and table selection
- **Real-Time Updates** — SignalR hub for live reservation notifications
- **POS Integration** — Oracle Micros POS stub for table mapping and transaction sync
- **RBAC** — 42 permissions across 10 groups

### Architecture

```
┌──────────────────────────────────────────────┐
│            Vue 3 SPA (Client)                │
│  Pinia Stores │ Vue Router │ Composition API │
│         Axios (JWT + X-Outlet-Id)            │
└─────────────────────┬────────────────────────┘
                      │ HTTPS
┌─────────────────────▼────────────────────────┐
│           ASP.NET Core 9 API                 │
│  Middleware: Exception → Auth → Tenant →     │
│  Outlet → Controllers                        │
│  Services: Auth, JWT, Notification, QR, POS  │
│  SignalR Hub: ReservationHub                 │
│  EF Core 9 + Global Query Filters           │
└─────────────────────┬────────────────────────┘
                      │
              ┌───────▼───────┐
              │ PostgreSQL 17 │
              └───────────────┘
```

---

## 2. Tech Stack

### Backend
| Component | Technology |
|-----------|-----------|
| Framework | ASP.NET Core 9 (C# / .NET 9) |
| ORM | Entity Framework Core 9 |
| Database | PostgreSQL 17 (Npgsql) |
| Auth | JWT Bearer (System.IdentityModel.Tokens.Jwt) |
| Password | BCrypt.Net-Next |
| Real-Time | SignalR |
| Email | MailKit / MimeKit (SMTP) |
| QR Codes | QRCoder |
| Excel | ClosedXML |
| Logging | Serilog |

### Frontend
| Component | Technology |
|-----------|-----------|
| Framework | Vue 3 (Composition API + `<script setup>`) |
| Language | TypeScript |
| Build | Vite |
| State | Pinia |
| UI | PrimeVue (Toast, Dialog) |
| Styling | Tailwind CSS + CSS Variables |
| HTTP | Axios |
| Icons | PrimeIcons |
| Router | Vue Router 4 |

---

## 3. Project Structure

```
ADDRez/
├── server/src/ADDRez.Api/
│   ├── Program.cs
│   ├── Authorization/        PermissionAttribute, PermissionRequirement
│   ├── Controllers/          12 controllers
│   ├── Data/                 AppDbContext + Seeders
│   ├── Entities/             30+ entities + Enums/
│   ├── Hubs/                 ReservationHub (SignalR)
│   ├── Middleware/            Exception, Tenant, Outlet
│   └── Services/             Auth, JWT, Notification, QR, POS
└── client/src/
    ├── layouts/              AppLayout.vue
    ├── router/               index.ts (route definitions + guards)
    ├── stores/               auth.ts, theme.ts
    ├── services/             api.ts (Axios instance)
    ├── types/                index.ts (670 lines of interfaces)
    └── views/                14 pages + 10 settings views
```

---

## 4. Backend — Data Model

### Entity Hierarchy

| Base Class | Fields | Purpose |
|------------|--------|---------|
| `BaseEntity` | Id, CreatedAt, UpdatedAt | Root base |
| `TenantEntity` : BaseEntity | + CompanyId | Multi-tenant scoping |
| `OutletEntity` : TenantEntity | + OutletId | Per-outlet scoping |

### Core Entities

**Company** (BaseEntity) — Top-level tenant. Fields: Name, Email, Phone, Website, LogoUrl, Timezone, DefaultCurrency, DefaultLocale, IsActive.

**Venue** (TenantEntity) — Physical location containing outlets. Fields: Name, Description, Address, City, Country, IsActive.

**Outlet** (TenantEntity) — Primary operational unit (restaurant/branch). Fields: VenueId, Name, Slug (for public URLs), Description, Address, Phone, Email, CoverImageUrl, GalleryImages (JSON), ThemeColor, DefaultGracePeriodMinutes (15), DefaultTurnTimeMinutes (90), AutoConfirmOnline, IsActive.

**User** (TenantEntity) — System users. Fields: Username, Email, PasswordHash (BCrypt), FirstName, LastName, Phone, AvatarUrl, IsActive, LastLoginAt. M2M: Roles, Outlets.

**Role** (TenantEntity) — Permission groups. Fields: Name, Slug, Description, IsSystem. M2M: Permissions, Users.

**Permission** (BaseEntity) — 42 granular permission keys. Fields: Key, Name, Group, Description.

### Reservation Entities

**Reservation** (OutletEntity) — Central booking entity. Key fields:
- Guest info: GuestName, GuestEmail, GuestPhone, GuestDateOfBirth, GuestGender, MembershipNo, RoomNo
- Booking: Covers (default 2), Date, Time, DurationMinutes (90), Status, Type, SeatingType, Method
- Assignment: CustomerId, TimeSlotId, TableId, CreatedByUserId
- Financial: DepositAmount, DepositPaid, DiscountPercent, DiscountReason
- Tracking: QrCode (base64), ConfirmationCode (ADR-XXXXX), CheckedInAt, SeatedAt, CheckedOutAt, CancelledAt, CancellationReason
- Relations: Tags (M2M), StatusHistory, GuestList, ChangesLogs

**ReservationStatusHistory** (BaseEntity) — Audit trail: ReservationId, UserId, FromStatus, ToStatus, Notes.

### Floor Plan Entities

**Layout** (OutletEntity) — Container for floor plans. Fields: Name, Description, IsDefault, IsActive. Has many FloorPlans and TimeSlots.

**FloorPlan** (BaseEntity) — A zone within a layout. Fields: LayoutId, Name, SortOrder, Width (1200), Height (800), BackgroundColor, IsActive. Has Tables and Landmarks.

**Table** (BaseEntity) — Dining table on canvas. Fields: FloorPlanId, TableTypeId, Name, Label, MinCovers (1), MaxCovers (4), Shape (Round/Rectangular/Square/Booth/Bar), X, Y, Width (80), Height (80), Rotation (0), IsCombinable, IsActive.

**Landmark** (BaseEntity) — Non-table objects. Types: Entrance, Kitchen, Bar, Wall, Door, Path, Stage, DJ Booth. Fields: FloorPlanId, Name, Type, Icon, X, Y, Width, Height, Rotation.

**TableType** (TenantEntity) — Standard, Booth, Bar, Outdoor.

**TableCombination** / **TableCombinationItem** — Multi-table grouping with combined capacity.

### Time Slot Entities

**TimeSlot** (OutletEntity) — Booking windows. Fields: Name, StartTime, EndTime, LayoutId, Monday–Sunday flags, StartDate/EndDate, MaxCovers (100), MaxReservations (50), TurnTimeMinutes (90), GracePeriodMinutes (15), RequireDeposit, DepositAmountPerPerson, IsActive.

**TimeSlotCategoryExclusion** — Blocks specific client categories from a time slot.

### Customer Entities

**Customer** (TenantEntity) — CRM profile. Fields: FirstName, LastName, Email, Phone, PhoneCountryCode, DateOfBirth, Gender, Nationality, Address/City/Country, Instagram, FacebookUrl, CompanyName, Position, ClientCategoryId, Status (Active/Blacklisted), TotalVisits, TotalSpend, NoShowCount, CancellationCount, LastVisitAt, BlacklistReason. Computed: FullName, AverageSpend. M2M: Tags.

**CustomerNote** (BaseEntity) — Staff notes: CustomerId, UserId, Note.

### Guest List Entities

**GuestList** (BaseEntity) — Per-reservation guest list: ReservationId, Name, MaxCapacity (100).

**GuestListItem** (BaseEntity) — Individual guest: GuestListId, Name, Email, Phone, Covers (1), Status (Invited/Confirmed/CheckedIn/Cancelled/NoShow), Notes, CheckedInAt.

### Tag & Category Entities

**Tag** (TenantEntity) — Labels for customers/reservations: Name, Color, Type (Customer/Reservation), TagCategoryId.

**TagCategory** (TenantEntity) — Tag groups: Name, Icon, Type, SortOrder.

**ClientCategory** (TenantEntity) — VIP tiers: Name, Description, Color, Priority, IsActive.

### Campaign & Communication

**Campaign** (TenantEntity) — Marketing campaigns: Name, Subject, Body, Channel, Status (Draft→Sent), TargetAudience, TargetCategoryId, TargetTagId, scheduling/stats fields.

**CampaignRecipient** (BaseEntity) — Per-customer delivery tracking.

**NotificationTemplate** (TenantEntity) — Reusable email/SMS templates with placeholders: `{GuestName}`, `{OutletName}`, `{Date}`, `{Time}`, `{Covers}`, `{ConfirmationCode}`, `{QrCodeBase64}`, etc.

**CommunicationLog** (TenantEntity) — Audit log for all sent communications.

**BirthdayReminderConfig** (TenantEntity) — Auto-birthday notification config: DaysBefore, Channel, TemplateId.

### Configuration & Logging

**GeneralConfiguration** (OutletEntity) — Key-value config per outlet. Global configs use `global.` prefix.

**TermsCondition** (TenantEntity) — Public booking terms: Title, Content, SortOrder.

**OperationsLog** (OutletEntity) — Audit trail: UserId, Action, EntityType, EntityId, Description, IpAddress.

**ChangesLog** (BaseEntity) — Field-level change tracking for reservations.

**ImportHistory** (TenantEntity), **GeneratedReport** (TenantEntity) — Bulk import and report generation tracking.

### POS Entities

**PosConfiguration** (OutletEntity) — Per-outlet POS config: PosType, ApiUrl, ApiKey, credentials, LastSyncAt.

**PosTableMapping** (BaseEntity) — Maps ADDRez tables to POS table IDs.

**PosTransaction** (OutletEntity) — Synced POS transactions: amounts, guest count, status, timestamps.

---

## 5. Backend — Enums

### ReservationStatus (with enforced transitions)
| Value | Allowed Transitions |
|-------|-------------------|
| Pending | → Confirmed, DepositPending, Cancelled |
| Confirmed | → CheckedIn, Seated, NoShow, Cancelled |
| DepositPending | → Confirmed, Cancelled |
| CheckedIn | → Seated, CheckedOut, Cancelled |
| Seated | → CheckedOut |
| CheckedOut | (terminal) |
| NoShow | → Confirmed |
| Cancelled | → Pending |

### Other Enums
- **ReservationType:** DineIn, Event, Birthday, Corporate, Group, PrivateDining, Lounge, Takeaway, Inhouse
- **ReservationMethod:** Phone, WalkIn, Online, Email, SocialMedia, App
- **SeatingType:** Seated, Standing
- **TableShape:** Round, Rectangular, Square, Booth, Bar
- **CustomerStatus:** Active, Blacklisted
- **TagType:** Customer, Reservation
- **CampaignStatus:** Draft, Scheduled, Sending, Sent, Failed
- **CommunicationChannel:** Email, Sms, WhatsApp, Push
- **CommunicationType:** Confirmation, Cancellation, Reminder, Update, Campaign, Birthday
- **GuestListItemStatus:** Invited, Confirmed, CheckedIn, Cancelled, NoShow

---

## 6. Backend — Database & Multi-Tenancy

### AppDbContext (35 DbSets)

**Multi-tenancy mechanisms:**
1. `SetTenantId(companyId)` — Called by TenantScopeMiddleware. Activates global query filters on all TenantEntity types.
2. `SetOutletId(outletId)` — Called by OutletScopeMiddleware. Scopes outlet-specific data.
3. **Global query filters** applied in `OnModelCreating()` for 22 entity types ensuring tenant isolation at ORM level.
4. **Automatic timestamps** — `SaveChanges` overrides set CreatedAt on insert and UpdatedAt on modify for all BaseEntity descendants.

---

## 7. Backend — Authentication & Authorization

### JWT Flow
1. `POST /api/auth/login` with `{username, password}`
2. `AuthService` verifies via BCrypt, checks active status
3. `JwtService` generates JWT with claims: user ID, username, email, company_id, full_name, roles (slugs), permissions (keys), outlet IDs
4. Token returned to client, stored in localStorage

**Config:** `Jwt:Key`, `Jwt:Issuer`, `Jwt:Audience`, `Jwt:ExpirationHours` in appsettings.json.

### Permission System
- `[Permission("key")]` attribute on controller actions
- `PermissionPolicyProvider` dynamically creates policies for `"Permission:*"` names
- `PermissionHandler` checks user's `permission` claims; **superadmin** role bypasses all checks

---

## 8. Backend — Middleware

Pipeline order: **ExceptionHandling → Auth → TenantScope → OutletScope → Controllers**

**ExceptionHandlingMiddleware** — Maps exceptions to HTTP codes: UnauthorizedAccessException→401, KeyNotFoundException→404, ArgumentException→400, others→500. Returns structured JSON.

**TenantScopeMiddleware** — Reads `company_id` from JWT claims, calls `db.SetTenantId()`.

**OutletScopeMiddleware** (BranchScopeMiddleware.cs) — Reads `X-Outlet-Id` header. Superadmin→allow any. Others→checks outlet_id claims. Denied→403. Allowed→sets outlet context.

---

## 9. Backend — API Controllers

### AuthController (`/api/auth`)
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/login` | Login (anonymous). Returns JWT + user. |
| GET | `/me` | Current user profile with roles/permissions/outlets. |
| PUT | `/profile` | Update own profile. |
| POST | `/update-password` | Change password. |

### DashboardController (`/api/dashboard`)
GET `/` — Returns KPIs (today reservations/covers/revenue with % change), week chart (7-day breakdown), top 5 customers, unconfirmed queue, outlet stats, status distribution, today's full list, future unconfirmed.

### ReservationsController (`/api/reservations`)
| Method | Endpoint | Permission | Description |
|--------|----------|------------|-------------|
| GET | `/` | reservations.view | Paginated list with filters |
| GET | `/{id}` | reservations.view | Single detail |
| POST | `/` | reservations.create | Create (generates ADR-XXXXX code) |
| PUT | `/{id}` | reservations.edit | Update fields + tags |
| DELETE | `/{id}` | reservations.delete | Delete |
| POST | `/{id}/status` | reservations.status | Status change with validation + notifications |
| POST | `/{id}/assign-table` | reservations.assign_table | Assign table |
| GET | `/calendar` | reservations.view | Calendar grouped by date |
| GET | `/capacity` | floor_plan.view | Today's capacity stats |
| POST | `/move` | reservations.mass_actions | Move between time slots |
| GET | `/search-guests` | reservations.create | Customer search autocomplete |

### CustomersController (`/api/customers`)
CRUD + blacklist toggle, birthdays by month, blacklist view, notes CRUD, customer reservations, activity log.

### FloorPlansController (`/api/floor-plans`)
GET layouts (with tables + today's status + landmarks), POST/PUT layouts, POST zones, PUT zone save (full upsert of tables + landmarks), GET flat table list.

### TimeSlotsController (`/api/time-slots`)
GET current outlet slots, GET all slots (cross-outlet), POST (multi-outlet creation), PUT (with category exclusions), DELETE.

### SettingsController (`/api/settings`)
Company, Outlets (with auto layout/floorplan creation), Users, Roles, Tag Categories, Tags, Client Categories, Notification Templates, Terms, General Configurations (global + per-outlet), Table Types.

### CampaignsController (`/api/campaigns`)
CRUD + send (builds recipient list by target audience: all/category/tag).

### GuestListsController (`/api/guest-lists`)
GET/auto-create per reservation, add/update/checkin/delete items.

### GateCheckerController (`/api/GateChecker`)
GET lookup by confirmation/QR code (today only), POST checkin (with SignalR notification).

### PublicBookingController (`/api/public-booking`) — All Anonymous
GET outlets, GET outlet detail, GET available slots, GET tables with availability, POST reserve (validates, anti-fraud, generates QR, creates/links customer, sends email, broadcasts SignalR).

### ReportsController (`/api/reports`)
Summary KPIs, reservation list, customer frequency, top spenders, revenue, outlet comparison, trends. Export: CSV (UTF-8 BOM for Arabic) and Excel (ClosedXML).

### LogsController (`/api/logs`)
Operations log and changes log with pagination and filters.

---

## 10. Backend — Services

**AuthService** — `LoginAsync()` (BCrypt verify, JWT generation), `GetUserByIdAsync()` (with roles/permissions/outlets).

**JwtService** — `GenerateToken()` creates JWT with user/role/permission/outlet claims. Configurable via appsettings.

**NotificationService** — Sends reservation confirmation/cancellation/reminder emails. Uses MailKit SMTP. Loads templates from DB with placeholder replacement ({GuestName}, {Date}, etc.). Generates QR codes for emails. Logs to CommunicationLogs. Falls back to professional dark-themed HTML templates with gold accents.

**QrCodeService** — `GenerateQrCodeBase64()` and `GenerateQrCodePng()`. Uses QRCoder with ECCLevel.M, 10px modules.

**OracleMicrosPosService** — Stub implementation. All methods log and return simulated responses. Methods: IsAvailable, CreatePosReservation, CancelPosReservation, GetTransaction, GetPosTables.

---

## 11. Backend — Real-Time (SignalR)

**ReservationHub** (`/hubs/reservations`) — Authorized hub.

Client methods: `JoinOutlet(outletId)`, `LeaveOutlet(outletId)`.

Server events: `ReservationCreated`, `ReservationUpdated`, `StatusChanged` — broadcast to outlet group `"outlet-{id}"`.

---

## 12. Backend — Seed Data

Created on first startup if no companies exist:

- **42 Permissions** across 10 groups
- **1 Company:** ADDRez Demo (Cairo, Egypt, EGP)
- **1 Venue:** The Grand Lounge
- **8 Outlets:** Parkfood, Barranco, Plaza, C-West, The Place, ViVa Oro, The Muse, Teppanyaki
- **6 Roles:** Super Admin (all), F&B Manager, Outlet Manager, Host/Hostess, Gate Checker, Viewer
- **4 Users:** admin, sarah.mgr, ahmed.host, fatima.gate (password: "password")
- **5 Client Categories:** VIP, Regular, Corporate, Influencer, Friends & Family
- **12 Tags:** Allergies, Birthday, Wheelchair, Window Seat, etc.
- **3 Notification Templates:** Confirmation, Cancellation, Reminder
- **3 Terms:** Cancellation, No-Show, Deposit policies
- **4 Table Types:** Standard, Booth, Bar, Outdoor
- **4 Layouts, 5 Floor Plans, 14 Tables, 5 Landmarks**
- **3 Time Slots:** Lunch (12-15), Dinner (18-23), Weekend Brunch (Fri-Sun 10-14)
- **6 Demo Customers, 4 Demo Reservations**

---

## 13. Frontend — Architecture

Vue 3 SPA using Composition API with `<script setup>` throughout.

- **No component library for layout** — Custom CSS + Tailwind + CSS variables for theming
- **PrimeVue** used selectively (Toast, Dialog)
- **Single Axios instance** auto-attaches JWT + outlet ID
- **Two Pinia stores:** auth and theme
- **Permission checks** in router guards and components via `auth.hasPermission()`

---

## 14. Frontend — Router & Navigation

### Routes
| Path | View | Permission |
|------|------|------------|
| `/login` | LoginView | guest only |
| `/dashboard` | DashboardView | dashboard.view |
| `/reservations` | ReservationsView | reservations.view |
| `/requests` | RequestsView | reservations.view |
| `/customers` | CustomersView | customers.view |
| `/customers/:id` | CustomerDetailView | customers.view |
| `/time-slots` | TimeSlotsView | time_slots.view |
| `/campaigns` | CampaignsView | campaigns.view |
| `/reports` | ReportsView | reports.view |
| `/gate-checker` | GateCheckerView | reservations.view |
| `/profile` | ProfileView | any auth |
| `/settings/*` | SettingsView + children | settings.* |
| `/book` | PublicOutletsView | public |
| `/book/:slug` | PublicBookingView | public |

### Navigation Guard
1. Public routes always accessible
2. Auth routes redirect to `/login` if no token
3. Guest routes redirect to `/dashboard` if authenticated
4. Permission check redirects to `/dashboard` if insufficient
5. Smart settings redirect to first accessible tab

---

## 15. Frontend — Stores

### Auth Store (`useAuthStore`)
- **State:** user, token, currentOutletId (all persisted to localStorage)
- **Actions:** login(), logout(), setOutlet(), refreshUser()
- **Getters:** isAuthenticated, permissions, hasPermission(perm) — superadmin bypasses all; supports prefix matching (e.g., "settings" matches "settings.*")

### Theme Store (`useThemeStore`)
- **State:** mode ('dark' | 'light', persisted)
- **Actions:** toggle(), apply() — adds `theme-dark` or `theme-light` class to `<html>`

---

## 16. Frontend — API Service Layer

**Axios instance** (`@/services/api.ts`):
- Base URL: `/api`
- Request interceptor: attaches `Authorization: Bearer <token>` and `X-Outlet-Id`
- Response 401 → clears auth, redirects to `/login`
- Response 403 (outlet) → retries with fallback outlet, then clears auth

---

## 17. Frontend — Pages & Views

### LoginView
Username/password form, show/hide toggle, quick demo login buttons (4 users), theme toggle.

### AppLayout
Collapsible sidebar (64px↔240px), pin/unpin (localStorage), hover-expand overlay mode. Top bar: page title, outlet switcher dropdown, profile dropdown. Theme toggle in sidebar footer. Nav items filtered by permissions.

### DashboardView
Greeting + KPI cards (with % change), status badges, 7-day bar chart, today's reservations table (sortable), top 5 customers, unconfirmed queue, future unconfirmed, outlet stats, status distribution.

### ReservationsView
Dual mode (List + Map). List: paginated table with filters. Map: interactive canvas with colored tables, guest names, landmarks. Reservation form panel (create/edit). Status change actions. Capacity indicators.

### RequestsView
Pending reservation request management. Filterable by status/date. Search by name/phone/code. Detail modal with approve/reject actions.

### CustomersView
Three tabs: List (paginated + category/tag filters), Birthdays (month picker), Blacklist. Click row to view detail.

### CustomerDetailView
Full profile with tabs: Overview (info + stats), Reservations (history), Notes (add/delete), Activity Log.

### TimeSlotsView
Time slots grouped by outlet. Create/edit form with day-of-week toggles, capacity, deposit, category exclusions, multi-outlet creation.

### CampaignsView
Campaign list with status badges. Create/edit form with target audience selector, channel, template. Send action with recipient count preview.

### ReportsView
Report type selector (summary, reservations, customer frequency, top spenders, revenue, outlet comparison, trends). Date range filter. Data tables with charts. CSV/Excel export buttons.

### GateCheckerView
Search input for confirmation/QR code. Displays reservation card with guest info, status, covers, date/time. Check-in button (if status allows). Reset to scan again.

### ProfileView
Three tabs: Profile (edit name/email/phone), Security (change password), Access (view role, permissions grouped by module, assigned outlets).

### PublicOutletsView
Public-facing grid of active outlets with images, descriptions, theme colors.

### PublicBookingView
Multi-step booking: outlet detail → date → time slot → table selection (interactive floor plan) → guest form → confirmation with QR code.

### FloorPlanView
Read-only interactive floor plan renderer. Tables colored by current reservation status. Landmarks displayed.

### Settings Views
- **SettingsView** — Tab container, tabs filtered by permission
- **CompanySettings** — Company name, email, phone, website, timezone, currency, locale
- **OutletsSettings** — CRUD outlets with areas, image upload, auto-confirm toggle
- **UsersSettings** — User CRUD, role/outlet assignment, password reset
- **RolesSettings** — Role CRUD with permission checkboxes (system roles read-only)
- **TagsCategoriesSettings** — Tag categories and tags CRUD with color pickers
- **ConfigurationsSettings** — Global and per-outlet key-value configs
- **TemplatesSettings** — Notification template CRUD with placeholder reference
- **TermsSettings** — Terms & conditions CRUD with sort order
- **FloorPlanEditor** — Full visual editor: layout/zone management, drag-and-drop tables and landmarks, resize, rotate, property panels

---

## 18. Frontend — TypeScript Types

670 lines of interfaces in `client/src/types/index.ts` covering:

- **Auth:** User, Role, OutletSummary, LoginRequest, LoginResponse
- **Pagination:** PaginatedResponse<T>, PaginationQuery
- **Dashboard:** DashboardKpis, WeekChartPoint, TopCustomer, ReservationSummary, OutletStat, StatusDistribution, TodayReservation, FutureUnconfirmed, DashboardData
- **Reservations:** ReservationStatus/Type/Method/SeatingType unions, Tag, Reservation, CreateReservationRequest, CapacityData, GuestSearchResult
- **Customers:** CustomerStatus, Customer, CustomerDetail, BirthdayEntry, BlacklistedCustomer, CustomerNote, CustomerReservation, CustomerActivityLog
- **Floor Plans:** TableShape, Layout, FloorPlan, TableItem, Landmark
- **Time Slots:** TimeSlot, TimeSlotFull
- **Settings:** CompanySettings, Outlet, OutletArea, UserListItem, RoleDetail, Permission, Category, TagSettings, TagCategory, NotificationTemplate, Terms
- **Campaigns:** CampaignStatus, Campaign
- **Guest Lists:** GuestListItemStatus, GuestList, GuestListItem
- **Public Booking:** PublicOutlet, PublicOutletDetail, PublicTimeSlot, PublicFloorPlan, PublicTable, PublicReservationRequest, PublicReservationResponse

---

## 19. Public Booking Flow

1. Customer visits `/book` — sees active outlet cards
2. Selects outlet → `/book/:slug` — sees outlet detail with gallery and terms
3. Picks date → API fetches available time slots (filtered by day-of-week, within date range, with availability counts)
4. Picks time slot → API fetches floor plans with table availability for that slot/date
5. Optionally selects a specific table on the interactive floor plan
6. Fills guest form (name, phone, email, covers, notes, special requests)
7. Submits → Backend validates:
   - Required fields, date in future, covers 1-50
   - Anti-fraud: max 3 pending reservations per phone per company
   - Slot availability (max reservations + max covers)
   - Table availability (no double-booking)
8. Creates reservation with status: `Confirmed` (if AutoConfirmOnline) or `Pending`
9. Generates confirmation code (ADR-XXXXX) and QR code (base64 PNG)
10. Finds or creates customer record by phone/email
11. Sends confirmation email (if auto-confirmed and SMTP configured)
12. Broadcasts `ReservationCreated` to staff via SignalR
13. Returns confirmation details with QR code to customer

---

## 20. Permission Matrix

### Permission Groups (42 total)

| Group | Permissions |
|-------|------------|
| **Dashboard** | dashboard.view |
| **Reservations** | reservations.view, .create, .edit, .delete, .status, .assign_table, .mass_actions, .checkin |
| **Floor Plan** | floor_plan.view, .edit, .manage_layouts |
| **Customers** | customers.view, .create, .edit, .delete, .blacklist, .notes, .merge |
| **Guest Lists** | guest_lists.view, .manage, .checkin |
| **Time Slots** | time_slots.view, .manage |
| **Campaigns** | campaigns.view, .create, .edit, .delete, .send |
| **Reports** | reports.view, .export |
| **Settings** | settings.company, .branches, .users, .roles, .tags, .categories, .templates, .terms, .general, .pos |
| **Operations** | operations.view_log, .view_changes |

### Role Assignments

| Role | Permissions |
|------|------------|
| **Super Admin** | All 42 |
| **F&B Manager** | All except settings.company, settings.roles, settings.pos |
| **Outlet Manager** | All except company/roles/pos/users/categories/logs settings |
| **Host / Hostess** | Dashboard, reservations (CRUD+status), floor_plan.view, customers (view/create/edit/notes), guest_lists, time_slots.view |
| **Gate Checker** | guest_lists.view, guest_lists.checkin, reservations.view, reservations.checkin |
| **Viewer** | Read-only: dashboard, reservations, floor_plan, customers, guest_lists, time_slots, reports (view only) |

### Demo Users

| Username | Role | Outlets | Password |
|----------|------|---------|----------|
| admin | Super Admin | All 8 | password |
| sarah.mgr | F&B Manager | Parkfood, Barranco, Plaza | password |
| ahmed.host | Host / Hostess | Parkfood, Barranco | password |
| fatima.gate | Gate Checker | Parkfood | password |
