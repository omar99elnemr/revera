**RESERVA**

Restaurant Reservation Management Platform

*Full System Specification & Architecture Blueprint*

Version 1.0 \| Confidential

  -----------------------------------------------------------------------
  **Stack Component**                 **Technology**
  ----------------------------------- -----------------------------------
  Frontend                            React 18 + TypeScript + Vite

  Backend                             ASP.NET Core 8 Web API

  Database                            PostgreSQL 16

  Real-time                           SignalR (WebSockets)

  Hosting                             IIS on Windows Server

  Canvas                              Konva.js

  Auth                                JWT + Refresh Tokens
  -----------------------------------------------------------------------

**1. Executive Summary & Vision**

RESERVA is an enterprise-grade restaurant reservation management platform inspired by OpenTable and Resy, purpose-built for multi-brand hospitality groups. It unifies table inventory, guest CRM, real-time floor management, and operational analytics across every outlet in a single, role-aware interface.

The system targets two distinct user groups that require fundamentally different experiences:

-   Internal staff (Hostess, Gate Checker, Outlet Manager, F&B Manager, Admin) --- demand speed, clarity, and real-time accuracy under pressure in a dim, fast-paced dining environment.

-   External guests --- need a frictionless, brand-appropriate booking flow on any device.

*Design north star: every primary action a hostess performs must be completable in three taps or fewer. Every second of hesitation is a second a guest is waiting.*

**1.1 Competitive Positioning**

  -------------------------------------------------------------------------------------------------
  **Capability**               **OpenTable**   **Resy**    **RESERVA**
  ---------------------------- --------------- ----------- ----------------------------------------
  Multi-brand / multi-outlet   Limited         Limited     Native --- core architecture

  Interactive floor canvas     Yes             Yes         Yes (Konva.js, full drag/drop)

  Guest CRM & tagging          Basic           Advanced    Advanced (Resy-style)

  Pacing & turn controls       Yes             Yes         Yes (configurable per slot)

  Role isolation (5 tiers)     No              No          Yes (RBAC with claim-level perms)

  Local / on-premise hosting   No              No          Yes (IIS + internal DNS)

  Waitlist with drag-to-seat   Yes             Yes         Yes

  Gate Checker role            No              No          Yes

  Dark mode optimized UI       Partial         Partial     Full --- designed for dim environments
  -------------------------------------------------------------------------------------------------

**2. System Architecture**

**2.1 Layered Architecture**

The system uses a clean layered architecture to enforce separation of concerns, testability, and long-term maintainability.

  ------------------------------------------------------------------------------------------------
  **Layer**              **Technology**                 **Responsibility**
  ---------------------- ------------------------------ ------------------------------------------
  Presentation           React 18 + TypeScript + Vite   UI rendering, routing, state management

  API Gateway            ASP.NET Core 8 Controllers     HTTP endpoints, auth, request validation

  Application Services   C# Service Classes             Use-case orchestration, business rules

  Domain                 C# Domain Entities + Enums     Core business logic, domain events

  Infrastructure         EF Core 8 + Npgsql             Database access, SignalR hubs, email/SMS

  Database               PostgreSQL 16                  Persistent storage, indexes, constraints
  ------------------------------------------------------------------------------------------------

**2.2 Deployment Topology**

All services are hosted locally behind the company\'s internal network on a Windows Server running IIS.

  -------------------------------------------------------------------------------------------------
  **Component**         **IIS Binding / Port**      **Notes**
  --------------------- --------------------------- -----------------------------------------------
  React SPA (static)    reserva.local / :80         Built assets served via IIS Static Files

  ASP.NET Core API      api.reserva.local / :5000   Reverse proxied through ASP.NET Core Module

  SignalR Hub           /hubs/floor (WS upgrade)    Persistent WebSocket connection for real-time

  PostgreSQL            localhost:5432              Not exposed externally; LAN-local only
  -------------------------------------------------------------------------------------------------

*All staff devices connect via browser to reserva.local. No native app is required. The internal DNS entry maps reserva.local to the Windows Server IP. For the gate checker tablet, a dedicated shortcut to reserva.local/gate is sufficient.*

**2.3 Frontend Architecture**

The React application is organized into feature-sliced modules. Each role loads only the feature modules its permissions allow.

  -------------------------------------------------------------------------------------
  **Module**            **Route**           **Authorized Roles**
  --------------------- ------------------- -------------------------------------------
  Floor Dashboard       /floor              Admin, F&B Mgr, Outlet Mgr, Hostess

  Timeline View         /timeline           Admin, F&B Mgr, Outlet Mgr, Hostess

  Reservation Form      /reservations/new   Admin, F&B Mgr, Outlet Mgr, Hostess

  Guest Directory       /guests             Admin, F&B Mgr, Outlet Mgr, Hostess

  Waitlist Board        /waitlist           Admin, F&B Mgr, Outlet Mgr, Hostess

  Gate Check-in         /gate               Admin, F&B Mgr, Outlet Mgr, Hostess, Gate

  Analytics             /analytics          Admin, F&B Mgr, Outlet Mgr

  User Management       /users              Admin, F&B Mgr

  System Settings       /settings           Admin only

  Table Layout Editor   /layout-editor      Admin, Outlet Mgr
  -------------------------------------------------------------------------------------

**3. Role-Based Access Control (RBAC)**

**3.1 Role Hierarchy**

Roles are strictly hierarchical. Each role inherits the permissions of all roles below it, plus its own exclusive capabilities. Permissions are enforced both on the API layer (ASP.NET Core policy middleware) and on the UI layer (React permission context --- controls rendering of components).

  ---------------------------------------------------------------------------------------------------------
  **Role**           **Level**      **Primary Responsibility**
  ------------------ -------------- -----------------------------------------------------------------------
  Admin              L5 (Highest)   Full system configuration, user management, all outlets

  F&B Manager        L4             Cross-outlet oversight, analytics, staff management

  Outlet Manager     L3             Manages one or more assigned outlets, table layouts, pacing config

  Hostess            L2             Creates/edits reservations, seats guests, manages waitlist, floor ops

  Gate Checker       L1 (Lowest)    Verifies guest arrival, marks check-in --- read-only beyond that
  ---------------------------------------------------------------------------------------------------------

**3.2 Permission Matrix**

  -----------------------------------------------------------------------------------------------
  **Feature / Action**        **Admin**   **F&B Mgr**   **Outlet Mgr**   **Hostess**   **Gate**
  --------------------------- ----------- ------------- ---------------- ------------- ----------
  Create reservation          ✓           ✓             ✓                ✓             ---

  Edit reservation            ✓           ✓             ✓                ✓             ---

  Cancel reservation          ✓           ✓             ✓                ✓             ---

  Mark no-show                ✓           ✓             ✓                ✓             ---

  Seat walk-in                ✓           ✓             ✓                ✓             ---

  Manage waitlist             ✓           ✓             ✓                ✓             ---

  Check-in guest (arrival)    ✓           ✓             ✓                ✓             ✓

  View floor map              ✓           ✓             ✓                ✓             ✓

  Edit table layout           ✓           ✓             ✓                ---           ---

  Configure pacing rules      ✓           ✓             ✓                ---           ---

  View guest profiles         ✓           ✓             ✓                ✓             ---

  Edit guest CRM notes        ✓           ✓             ✓                ✓             ---

  View analytics/reports      ✓           ✓             ✓                ---           ---

  Manage staff users          ✓           ✓             ---              ---           ---

  Manage outlet settings      ✓           ✓             ✓                ---           ---

  Manage brands & outlets     ✓           ---           ---              ---           ---

  System settings             ✓           ---           ---              ---           ---

  Audit log access            ✓           ✓             ---              ---           ---
  -----------------------------------------------------------------------------------------------

*Outlet Managers are scoped: they can only see and modify data belonging to their assigned outlet(s). An F&B Manager can see all outlets within their brand. Admins see everything.*

**3.3 JWT Claim Structure**

Each JWT access token carries the following claims to drive both API authorization and frontend permission checks:

{ \"sub\": \"user-uuid\", \"role\": \"Hostess\", \"outlets\": \[\"outlet-id-1\",\"outlet-id-2\"\],

\"brand\": \"brand-uuid\", \"name\": \"Sara Ahmed\", \"exp\": 1712000000 }

**4. Organization & Venue Data Model**

**4.1 Entity Hierarchy**

The system mirrors real-world hospitality group structures. A single company may operate multiple brands (Italian Bistro, Rooftop Bar), each with one or more physical outlets (Marina Branch, Downtown), each containing one or more floor sections, each containing tables.

  -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  **Entity**          **Description**                                           **Key Fields**
  ------------------- --------------------------------------------------------- -------------------------------------------------------------------------------------------------------------
  Company             The owning hospitality group                              company_id, name, logo_url, timezone

  Brand               A restaurant concept / brand under the company            brand_id, company_id, name, primary_color, logo_url, font

  Outlet              A physical location of a brand                            outlet_id, brand_id, name, address, phone, open_time, close_time, slot_duration_min

  Floor / Section     A named area within an outlet (e.g. Terrace, Main Hall)   floor_id, outlet_id, name, background_image_url, width_px, height_px

  Table               A bookable surface on a floor                             table_id, floor_id, number, capacity, min_capacity, shape, pos_x, pos_y, rotation, is_active, is_combinable

  Table Combination   A virtual super-table from joined tables                  combo_id, outlet_id, label, table_ids\[\], total_capacity
  -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------

*Each brand carries its own color and logo. The UI injects these values as CSS custom properties at login, so the interface automatically re-skins per brand without any code change. A hostess switching between outlets sees the brand\'s identity refresh instantly.*

**4.2 Table Attributes Detail**

  -------------------------------------------------------------------------------------------------------------------------------------------
  **Field**               **Type**                               **Purpose**
  ----------------------- -------------------------------------- ----------------------------------------------------------------------------
  shape                   ENUM: round, square, rectangle, oval   Drives the canvas renderer --- correct shape is drawn

  pos_x / pos_y           FLOAT                                  Canvas coordinates; saved on every drag event

  rotation                FLOAT (degrees)                        Allows angled tables on irregular floor plans

  min_capacity            INT                                    Minimum party size --- prevents overbooking small tables with tiny parties

  is_combinable           BOOL                                   Flag to allow this table to join a combination

  turnover_override_min   INT (nullable)                         Per-table dining duration override, else use outlet default
  -------------------------------------------------------------------------------------------------------------------------------------------

**5. Reservation Engine**

**5.1 Reservation Lifecycle States**

Every reservation passes through a defined state machine. Transitions are logged to the audit table and broadcast via SignalR to all connected dashboards.

  -------------------------------------------------------------------------------------------------------------------------
  **State**     **Meaning**                                                       **Allowed Transitions**
  ------------- ----------------------------------------------------------------- -----------------------------------------
  Requested     Online booking awaiting confirmation (if manual approval is on)   → Confirmed, Cancelled

  Confirmed     Reservation is accepted and active                                → Arrived, NoShow, Cancelled

  Arrived       Guest has been physically checked in at the gate                  → Seated, Cancelled

  Seated        Party has been assigned a table and is dining                     → Completed

  Completed     Dining session ended; table released                              (terminal)

  NoShow        Guest did not arrive within grace period                          (terminal --- tracked on guest profile)

  Cancelled     Reservation was cancelled by guest or staff                       (terminal --- reason logged)

  WalkIn        No prior reservation; guest directly seated                       → Seated → Completed
  -------------------------------------------------------------------------------------------------------------------------

**5.2 Reservation Fields (Full Schema)**

  --------------------------------------------------------------------------------------------------------------------------------------
  **Field**             **Type**                                                **Notes**
  --------------------- ------------------------------------------------------- --------------------------------------------------------
  reservation_id        UUID (PK)                                               

  guest_id              UUID (FK → guests)                                      Nullable for anonymous walk-ins

  outlet_id             UUID (FK → outlets)                                     

  party_size            INT                                                     Validated against selected table(s) capacity

  reservation_start     TIMESTAMPTZ                                             Stored in UTC; displayed in outlet timezone

  reservation_end       TIMESTAMPTZ                                             Calculated: start + turnover time for party size

  status                ENUM (see 5.1)                                          

  source                ENUM: Online, Hostess, WalkIn, Phone, VIP, ThirdParty   Used in analytics

  special_requests      TEXT                                                    Freeform guest notes (dietary, occasion, seating pref)

  internal_notes        TEXT                                                    Staff-only notes not visible to guest

  deposit_amount        DECIMAL(10,2)                                           Nullable; if set, payment_status tracks deposit

  payment_status        ENUM: None, Pending, Paid, Refunded                     

  confirmation_code     VARCHAR(8)                                              Human-readable code for gate check-in (e.g. RES-4F2A)

  created_by            UUID (FK → users)                                       

  created_at            TIMESTAMPTZ                                             

  updated_at            TIMESTAMPTZ                                             Auto-updated on any change
  --------------------------------------------------------------------------------------------------------------------------------------

**5.3 Conflict Detection Algorithm**

Before any table is assigned, the system executes an overlap check. A new reservation (start_new, end_new) conflicts with an existing one (start_ex, end_ex) on the same table if and only if:

start_new \< end_existing AND end_new \> start_existing

In PostgreSQL this is implemented as:

SELECT 1 FROM reservation_tables rt

JOIN reservations r ON r.reservation_id = rt.reservation_id

WHERE rt.table_id = ANY(:table_ids)

AND r.status IN (\'confirmed\',\'arrived\',\'seated\')

AND r.reservation_start \< :new_end

AND r.reservation_end \> :new_start

LIMIT 1;

*The buffer_minutes column on outlets table adds a cleaning gap. If outlet.buffer_minutes = 15, end_new is extended by 15 minutes in the conflict query. This prevents back-to-back seating without reset time.*

**5.4 Turnover Time Configuration**

Dining duration is estimated from party size. Each outlet has a configurable turnover matrix:

  ------------------------------------------------------------------------------------------
  **Party Size Range**        **Default Duration**         **Configurable Per Outlet**
  --------------------------- ---------------------------- ---------------------------------
  1--2 guests                 75 minutes                   Yes

  3--4 guests                 105 minutes                  Yes

  5--6 guests                 135 minutes                  Yes

  7--10 guests                165 minutes                  Yes

  11+ guests (buyout/event)   Custom --- set per booking   Yes
  ------------------------------------------------------------------------------------------

**6. Table Optimization & Auto-Assignment**

**6.1 The Problem with Naive Assignment**

A naive system assigns the first available table that fits the party. This quickly leads to capacity fragmentation --- large tables occupied by small parties while mid-size groups find nothing available. Professional platforms use a fit-score algorithm to minimize waste.

**6.2 Fit-Score Algorithm**

For every incoming booking request, the system scores all eligible tables and selects the minimum-waste option:

Step 1: Filter candidate tables

WHERE capacity \>= party_size

AND capacity \<= party_size + WASTE_CEILING \-- configurable, default 3

AND table is free during \[start, end\]

AND table is active AND outlet matches

Step 2: Score each candidate

fit_score = table.capacity - party_size \-- lower is better

Step 3: Apply tiebreakers (in order)

1\. Prefer tables not adjacent to already-occupied tables (noise separation)

2\. Prefer tables whose section matches the preference flag on guest profile

3\. Prefer table with lowest table_number (deterministic)

Step 4: Return best_table WHERE MIN(fit_score)

*WASTE_CEILING prevents the algorithm from assigning a 10-seat table to a party of 2 even if nothing else is free. Instead it returns no auto-suggestion and prompts the hostess to decide manually or enable a table combination.*

**6.3 Table Combination Logic**

When a party size exceeds the largest single table, the system searches for combinable table pairs:

Step 1: Find pairs WHERE t1.is_combinable AND t2.is_combinable

AND t1.capacity + t2.capacity \>= party_size

AND both tables free during \[start, end\]

Step 2: Score pairs by combined_capacity - party_size (minimize waste)

Step 3: Prefer pairs on the same floor section (proximity)

Step 4: Return best pair as a virtual combination

Combinations are stored in the reservation_tables junction table as two separate rows. The canvas renders a visual merge bracket around combined tables.

**6.4 Pacing System**

Reservation pacing prevents kitchen and service overload by capping the number of new parties starting within each time slot. Every outlet configures its pacing grid independently.

  ---------------------------------------------------------------------------------------------------------------
  **Pacing Parameter**    **Description**                                                **Example Value**
  ----------------------- -------------------------------------------------------------- ------------------------
  slot_duration_min       Granularity of time slots across the operating day             15 minutes

  max_covers_per_slot     Maximum party covers (total guests) accepted per slot          24 covers

  max_bookings_per_slot   Alternative: cap by number of reservations instead of covers   6 bookings

  large_party_weight      Multiplier for parties \>= large_party_threshold               2x

  large_party_threshold   Party size that triggers the weight multiplier                 7 guests

  peak_hour_override      Higher cap for known high-demand windows                       30 covers 19:00--21:00
  ---------------------------------------------------------------------------------------------------------------

The pacing check at booking time:

current_covers = SUM(party_size) FROM reservations

WHERE outlet_id = :oid

AND reservation_start \>= :slot_start

AND reservation_start \< :slot_start + slot_duration

AND status NOT IN (\'cancelled\',\'noshow\');

effective_covers = current_covers + (party_size \* weight_multiplier)

IF effective_covers \> max_covers_per_slot

THEN slot = UNAVAILABLE; try next slot

**7. Guest CRM (Resy-Inspired)**

**7.1 Guest Profile**

Every guest has a persistent profile that enriches over time. Hostesses can view the full profile on a side panel before seating, enabling personalized service.

  -----------------------------------------------------------------------------------------------------------------------------------------
  **Field**                **Type / Source**                                   **Purpose**
  ------------------------ --------------------------------------------------- ------------------------------------------------------------
  guest_id                 UUID                                                

  first_name / last_name   Manual / online form                                

  phone                    Manual / online form                                Primary lookup key

  email                    Manual / online form                                Notification delivery

  vip_status               ENUM: None, Regular, VIP, VVIP, Celebrity, Critic   Drives alert on arrival

  dietary_restrictions     TEXT\[\]                                            Shown in reservation form: e.g. \[\'halal\',\'nut-free\'\]

  seating_preference       ENUM: Indoor, Outdoor, Bar, Private, Any            Used in table suggestion

  preferred_language       VARCHAR(10)                                         Drive notification language

  visit_count              INT (auto)                                          Incremented on each Completed reservation

  no_show_count            INT (auto)                                          Incremented on each NoShow state change

  last_visit_at            TIMESTAMPTZ (auto)                                  

  lifetime_spend           DECIMAL (POS integration hook)                      Optional; connects to POS system

  birthday                 DATE                                                Triggers birthday reminder 7 days before

  tags                     TEXT\[\] (managed by staff)                         Custom labels: e.g. \[\'influencer\',\'wine-club\'\]

  is_blocked               BOOL                                                Prevents online booking; hostess override available
  -----------------------------------------------------------------------------------------------------------------------------------------

**7.2 Guest Lookup & Recognition**

When a hostess starts typing in the guest search field, a debounced API call searches across phone, name, email, and confirmation code simultaneously. Results are ranked:

-   Exact phone match --- ranked first (most reliable identifier)

-   Exact confirmation code match --- ranked first (gate check-in path)

-   Full name match --- ranked second

-   Partial name match --- ranked third with fuzzy scoring

**7.3 VIP Alert System**

When a VIP or VVIP guest\'s reservation transitions to Arrived, the system broadcasts a SignalR event to all connected manager dashboards, causing a toast notification with the guest\'s name, VIP tier, visit count, and any active notes. This mirrors how Resy\'s manager alerts work in practice.

**7.4 Tags & Blacklist**

  -----------------------------------------------------------------------------------------------------------------------------
  **Tag Category**   **Examples**                                           **Effect**
  ------------------ ------------------------------------------------------ ---------------------------------------------------
  Loyalty            VIP, Frequent Diner, Member                            Icon badge on reservation card

  Operational        Requires High Chair, Wheelchair Access, Late Arrival   Alert icon on table tile

  Sensitivity        Food Critic, Journalist, Influencer                    Silent alert to manager on arrival

  Risk               No-Show History, Deposit Required                      Forces deposit on online booking

  Block              Blocked (reason stored in notes)                       Rejected on online booking; hostess must override
  -----------------------------------------------------------------------------------------------------------------------------

**8. Interactive Floor Map Engine**

**8.1 Canvas Technology**

The floor map is built on Konva.js, a 2D canvas library for React. Each table is a Konva Shape node carrying its state as data attributes. The canvas layer re-renders only changed nodes, enabling smooth performance even with 80+ tables.

  ----------------------------------------------------------------------------------------------------------------------
  **Canvas Feature**            **Implementation**
  ----------------------------- ----------------------------------------------------------------------------------------
  Table shapes                  Round → Konva.Circle; Square/Rect → Konva.Rect with cornerRadius; Oval → Konva.Ellipse

  Drag & drop (layout editor)   Konva.Draggable on each table node; pos_x/pos_y saved on dragend

  Zoom & pan                    Konva.Stage scale + drag on stage when not in select mode

  Table selection               Click fires onTableSelect; selected node gets blue ring overlay

  Status color fill             Re-applied via React state on every SignalR update --- no full re-render

  Combination bracket           Konva.Line drawn between combined table centroids with dashed style

  Seat capacity badge           Konva.Label (Text + Tag) anchored to top-right of each shape

  Hover tooltip                 Konva.Tooltip shown on mouseenter: guest name, party, arrival time
  ----------------------------------------------------------------------------------------------------------------------

**8.2 Table Status Visual System**

  --------- ------------------- -----------------------------------------------------------------------------
            **Available**       Table is free --- no active or upcoming reservation within the next slot

            **Reserved**        Confirmed reservation exists --- shows guest name and arrival time on hover

            **Arriving Soon**   Reservation start is within the next 15 minutes --- pulsing animation

            **Occupied**        Party is currently seated --- shows time elapsed and party size

            **Selected**        Hostess has clicked this table --- reservation form opens in right panel

            **Unavailable**     Blocked by manager or outside operating hours

            **Cleaning**        Table released; cleaning in progress --- will become Available shortly
  --------- ------------------- -----------------------------------------------------------------------------

**8.3 Layout Editor Mode**

Outlet Managers access a dedicated layout editor (route /layout-editor) that overlays the same Konva canvas with an editing toolbar:

-   Add table --- select shape, assign number and capacity, click canvas to place

-   Move table --- drag any table to reposition; coordinates auto-saved

-   Rotate table --- rotate handle on selected table

-   Resize table --- corner drag handles

-   Delete table --- only if no active reservations exist

-   Upload floor background --- PNG/SVG floor plan image as canvas backdrop

-   Add floor/section --- tabbed sections allow multi-floor outlets

**9. Waitlist System**

**9.1 Waitlist Entry Lifecycle**

  ----------------------------------------------------------------------------------------------------------------
  **Status**    **Meaning**                                        **Transition**
  ------------- -------------------------------------------------- -----------------------------------------------
  Waiting       Guest is physically present; no table yet          → Notified or Cancelled

  Notified      System sent \'table ready\' SMS/notification       → Seated or Expired

  Seated        Table was assigned; converted to a reservation     (terminal)

  Expired       Guest did not respond within response_window_min   (terminal --- increments guest no-show count)

  Cancelled     Guest left voluntarily                             (terminal)
  ----------------------------------------------------------------------------------------------------------------

**9.2 Drag-to-Seat**

The waitlist panel (left sidebar) lists waiting guests as draggable cards. A hostess drags a guest card and drops it onto a green (Available) table on the floor canvas. The system:

1.  Validates party size against table capacity.

2.  Runs the conflict check for the current time.

3.  Creates a new WalkIn-type reservation with status = Seated.

4.  Updates the waitlist entry to Seated.

5.  Broadcasts the floor state change via SignalR.

**9.3 Estimated Wait Calculation**

Estimated wait time is calculated dynamically each time a guest is added to the waitlist:

occupied_tables_that_fit = tables WHERE capacity \>= party_size AND status = \'occupied\'

earliest_release = MIN(reservation_end) FROM those tables

estimated_wait = earliest_release - NOW() (rounded up to nearest 5 min)

**10. Reservation Timeline View**

**10.1 Layout**

The timeline view renders a horizontal Gantt-style grid where rows are tables and columns are time slots. It is the primary view for planning-mode operations --- useful for pre-service setup and shift handover briefings.

  -----------------------------------------------------------------------------------------------
  **Element**           **Description**
  --------------------- -------------------------------------------------------------------------
  Y-axis (rows)         Each row = one table, grouped by floor section

  X-axis (columns)      Each column = one slot_duration_min interval (e.g. 15 min)

  Reservation block     Colored bar spanning start→end; shows guest name and party size

  Current time marker   Vertical red line at the current moment --- auto-scrolls to center

  Hover tooltip         Full reservation details: guest, phone, party, status, special requests

  Click action          Opens the reservation detail panel on the right for editing

  Conflict highlight    Overlapping blocks shown with a red diagonal hatch pattern
  -----------------------------------------------------------------------------------------------

**10.2 Shift Summary Bar**

Above the grid, a summary bar displays live aggregate metrics for the current service shift:

-   Total confirmed reservations in next 3 hours

-   Covers currently seated vs. total cover capacity

-   Number of guests on waitlist

-   Number of no-shows flagged today

-   Tables currently in Cleaning status

**11. Gate Checker Module**

**11.1 Role Overview**

The Gate Checker is a dedicated role intended for entrance staff --- a door host or reception person who verifies arriving guests before they are escorted to the table. This role has the most restricted permission set but is optimized for speed.

**11.2 Gate Check-in Flow**

6.  Gate Checker opens /gate on a tablet or phone at the entrance.

7.  Guest provides name, phone number, or confirmation code (e.g. RES-4F2A).

8.  System searches and returns matching reservation with photo (if uploaded) and VIP flag.

9.  Gate Checker taps Check-In. Status transitions: Confirmed → Arrived.

10. SignalR broadcasts the Arrived event to all hostess dashboards instantly.

11. Hostess receives a notification card and assigns a table.

*The Gate Checker cannot create, edit, or cancel reservations. They cannot see the full guest CRM profile. They see only: name, party size, reservation time, VIP indicator, and arrival status. This minimizes distraction and speeds up the check-in action.*

**11.3 QR Code Check-in (Optional Enhancement)**

Guests receive a confirmation email/SMS with a QR code. The gate tablet camera scans the QR code and auto-populates the search, completing check-in in two taps. QR payload is the confirmation_code field (URL-safe, 8 characters).

**12. Real-Time Engine (SignalR)**

**12.1 Hub Architecture**

All real-time updates flow through a single SignalR hub: FloorHub. Clients subscribe to outlet-scoped groups on connection. This ensures a hostess at the Marina Branch does not receive updates from the Downtown Branch.

  -----------------------------------------------------------------------------------------------------------------------------------
  **SignalR Event**      **Trigger**                                                    **Recipients**
  ---------------------- -------------------------------------------------------------- ---------------------------------------------
  table-status-changed   Any reservation state change, walk-in created, table blocked   All clients in outlet group

  reservation-created    New reservation confirmed (any source)                         All clients in outlet group

  reservation-updated    Edit to any reservation field                                  All clients in outlet group

  guest-arrived          Gate checker marks arrival                                     Hostess + Manager dashboards

  vip-arrival-alert      VIP/VVIP guest arrives                                         Manager role clients only

  waitlist-updated       Any waitlist change (add/remove/seat)                          All clients in outlet group

  pacing-limit-reached   A time slot hits its cover cap                                 Hostess dashboard --- shows slot as blocked
  -----------------------------------------------------------------------------------------------------------------------------------

**12.2 Reconnection Strategy**

Because the system is local-network hosted with occasional Wi-Fi drops, clients implement exponential backoff reconnection with a local state cache:

-   On disconnect: UI shows a subtle \'Reconnecting\...\' banner; cached floor state remains visible.

-   Retry intervals: 1s → 2s → 4s → 8s → 16s → 30s (cap).

-   On reconnect: client sends its last-known event_sequence_id and the server replays any missed events.

-   If gap is too large (\>5 minutes offline): full floor state refresh is triggered.

**13. Complete Database Schema**

**13.1 Schema Groups**

Tables are organized into logical groups. All tables use UUID primary keys and include created_at / updated_at TIMESTAMPTZ columns.

**Group A --- Organization**

  --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  **Table**         **Key Columns**
  ----------------- --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  companies         company_id, name, logo_url, timezone, is_active

  brands            brand_id, company_id, name, primary_color, secondary_color, logo_url, font_family

  outlets           outlet_id, brand_id, name, address, phone, timezone, open_time, close_time, slot_duration_min, buffer_min, max_covers_per_slot, large_party_threshold, large_party_weight, is_active

  floors            floor_id, outlet_id, name, sort_order, background_image_url, canvas_width, canvas_height
  --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------

**Group B --- Tables & Combinations**

  -----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  **Table**                   **Key Columns**
  --------------------------- -------------------------------------------------------------------------------------------------------------------------------------------------------------
  tables                      table_id, floor_id, outlet_id, table_number, capacity, min_capacity, shape, pos_x, pos_y, rotation, is_combinable, is_active, turnover_override_min, status

  table_combinations          combo_id, outlet_id, label, total_capacity, is_active

  table_combination_members   combo_id, table_id

  table_blocks                block_id, table_id, start_at, end_at, reason, created_by
  -----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------

**Group C --- Guests**

  --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  **Table**            **Key Columns**
  -------------------- -----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  guests               guest_id, first_name, last_name, phone, email, vip_status, birthday, seating_preference, preferred_language, visit_count, no_show_count, lifetime_spend, is_blocked, block_reason

  guest_tags           tag_id, guest_id, tag, created_by, created_at

  guest_notes          note_id, guest_id, note, is_internal, created_by, created_at

  guest_dietary        diet_id, guest_id, restriction (halal, kosher, vegan, nut-free, etc.)
  --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------

**Group D --- Reservations**

  -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  **Table**                **Key Columns**
  ------------------------ ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  reservations             reservation_id, guest_id, outlet_id, party_size, reservation_start, reservation_end, status, source, special_requests, internal_notes, deposit_amount, payment_status, confirmation_code, created_by, created_at, updated_at

  reservation_tables       id, reservation_id, table_id, is_primary (for multi-table bookings)

  reservation_status_log   log_id, reservation_id, from_status, to_status, changed_by, changed_at, reason
  -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------

**Group E --- Waitlist**

  --------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  **Table**         **Key Columns**
  ----------------- --------------------------------------------------------------------------------------------------------------------------------------------------------
  waitlist          waitlist_id, outlet_id, guest_id, party_size, arrival_time, status, estimated_wait_min, notified_at, response_deadline, assigned_reservation_id, notes

  --------------------------------------------------------------------------------------------------------------------------------------------------------------------------

**Group F --- Users & RBAC**

  -----------------------------------------------------------------------------------------------------
  **Table**            **Key Columns**
  -------------------- --------------------------------------------------------------------------------
  users                user_id, email, password_hash, first_name, last_name, is_active, last_login_at

  roles                role_id, name (Admin/FBManager/OutletManager/Hostess/GateChecker)

  user_roles           user_id, role_id, brand_id (nullable), outlet_id (nullable) --- outlet scoping

  refresh_tokens       token_id, user_id, token_hash, expires_at, revoked_at
  -----------------------------------------------------------------------------------------------------

**Group G --- Configuration & Pacing**

  -----------------------------------------------------------------------------------------------------------------------------------------
  **Table**            **Key Columns**
  -------------------- --------------------------------------------------------------------------------------------------------------------
  pacing_rules         rule_id, outlet_id, day_of_week (0--6), slot_start_time, slot_end_time, max_covers, max_bookings, is_peak_override

  turnover_matrix      matrix_id, outlet_id, min_party_size, max_party_size, duration_min

  outlet_hours         hours_id, outlet_id, day_of_week, open_time, close_time, is_closed

  blackout_dates       blackout_id, outlet_id, date, reason, block_type (full/partial)
  -----------------------------------------------------------------------------------------------------------------------------------------

**Group H --- Audit & Analytics**

  -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  **Table**                     **Key Columns**
  ----------------------------- -------------------------------------------------------------------------------------------------------------------------------------------------------
  audit_logs                    log_id, user_id, action, entity_type, entity_id, old_value (JSON), new_value (JSON), ip_address, timestamp

  reservation_analytics_daily   snapshot_id, outlet_id, date, total_reservations, total_covers, walk_ins, no_shows, cancellations, avg_turnover_min (materialized view / nightly job)
  -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------

**14. API Design**

**14.1 Endpoint Groups**

  ------------------------------------------------------------------------------------------------------------------------
  **Endpoint Group**   **Base Path**                       **Primary Operations**
  -------------------- ----------------------------------- ---------------------------------------------------------------
  Authentication       /api/auth                           POST login, POST refresh, POST logout

  Users                /api/users                          CRUD users, assign roles, reset password

  Organizations        /api/companies, /brands, /outlets   CRUD for full org hierarchy

  Floors & Tables      /api/outlets/{id}/floors, /tables   CRUD floors, tables; save canvas layout

  Reservations         /api/reservations                   Create, update, cancel, status-change, list with filters

  Availability         /api/outlets/{id}/availability      GET available slots + table suggestions for a date/party-size

  Guests               /api/guests                         CRUD guest profiles, tags, notes, dietary

  Waitlist             /api/outlets/{id}/waitlist          Add, update, seat, cancel waitlist entries

  Check-in             /api/reservations/{id}/checkin      Gate checker arrival action

  Analytics            /api/analytics/outlets/{id}         Summary stats, charts data, export

  Pacing               /api/outlets/{id}/pacing            GET/PUT pacing rules per slot

  Notifications        /api/notifications/test             Test SMS/email delivery
  ------------------------------------------------------------------------------------------------------------------------

**14.2 Availability Response Contract**

The availability endpoint is the most performance-critical. It powers both the customer booking flow and the hostess \'suggest a table\' feature. Response:

{ \"date\": \"2024-11-15\",

\"slots\": \[

{ \"time\": \"18:00\", \"available_covers\": 16, \"pacing_remaining\": 8,

\"suggested_tables\": \[{ \"table_id\": \"\...\", \"number\": \"T4\", \"capacity\": 4, \"waste\": 1 }\] },

{ \"time\": \"18:15\", \"available_covers\": 24, \"pacing_remaining\": 24, \"suggested_tables\": \[\...\] },

{ \"time\": \"18:30\", \"available_covers\": 0, \"pacing_remaining\": 0, \"suggested_tables\": \[\] }

\]

}

**15. Notification System**

**15.1 Notification Triggers**

  ---------------------------------------------------------------------------------------------------------
  **Trigger Event**                **Recipient**     **Channel**               **Timing**
  -------------------------------- ----------------- ------------------------- ----------------------------
  Reservation Confirmed            Guest             SMS + Email               Immediately

  Reservation Reminder             Guest             SMS                       24 hours before

  Same-day Reminder                Guest             SMS                       3 hours before

  Table Ready (Waitlist)           Guest             SMS                       On status = Notified

  Guest Arrived (VIP)              Manager on duty   In-app push               Immediately on check-in

  Reservation Cancelled            Guest             Email                     Immediately

  Deposit Required (new booking)   Guest             Email with payment link   Immediately

  Birthday this week               Hostess digest    In-app digest             Daily at 08:00

  No-show flagged                  Outlet Manager    In-app notification       After grace period expires
  ---------------------------------------------------------------------------------------------------------

**15.2 SMS & Email Integration**

The notification infrastructure is provider-agnostic. A NotificationService interface allows swapping providers. Recommended integrations for the MENA/local market:

-   SMS: Twilio, Unifonic (Saudi/UAE), or local carrier API

-   Email: SendGrid, Mailgun, or SMTP relay on the Windows Server

-   WhatsApp Business API (high adoption in the region) --- same interface, different adapter

*All notification templates support multi-language (Arabic / English). Language is selected from the guest\'s preferred_language field. Templates are stored in the database and editable by Admins through the settings panel.*

**16. Analytics & Reporting**

**16.1 Metrics by Role**

  -----------------------------------------------------------------------------------------------
  **Metric**                                        **Admin**     **F&B Mgr**    **Outlet Mgr**
  ------------------------------------------------- ------------- -------------- ----------------
  Total reservations (daily/weekly/monthly)         All outlets   All in brand   Own outlet

  Total covers served                               All outlets   All in brand   Own outlet

  Walk-in vs. reservation ratio                     ✓             ✓              ✓

  No-show rate (%)                                  ✓             ✓              ✓

  Cancellation rate (%)                             ✓             ✓              ✓

  Average table turnover time                       ✓             ✓              ✓

  Peak hour heatmap                                 ✓             ✓              ✓

  Source breakdown (online/hostess/walk-in/phone)   ✓             ✓              ✓

  Top 20 guest frequency                            ✓             ✓              ✓

  Revenue per seat (if POS connected)               ✓             ✓              ---

  Outlet comparison (side by side)                  ✓             ✓              ---

  Staff productivity (reservations per hostess)     ✓             ---            ---
  -----------------------------------------------------------------------------------------------

**16.2 Data Export**

All reports are exportable as CSV and PDF with one click. Scheduled reports can be emailed to managers on a daily or weekly cadence, configured per outlet.

**17. UI / UX Design System**

**17.1 Three-Panel Layout**

The main dashboard uses a fixed three-panel layout that remains constant across all staff roles. The content of each panel adapts to the user\'s role and current context.

  --------------------------------------------------------------------------------------------------------------------------------------------
  **Panel**       **Width**                          **Contents**
  --------------- ---------------------------------- -----------------------------------------------------------------------------------------
  Left Sidebar    280px (collapsible to 64px)        Outlet selector, date/time picker, reservation list, waitlist queue, quick guest search

  Center Canvas   Flexible (fills remaining width)   Konva.js floor map OR timeline grid; toggled by top tab bar

  Right Drawer    380px (slides in on context)       Reservation form, guest profile, table detail, confirmation summary
  --------------------------------------------------------------------------------------------------------------------------------------------

**17.2 Light & Dark Mode Palettes**

  --------------------------------------------------------------------------------------------
  **Token**             **Light Mode**        **Dark Mode**         **Usage**
  --------------------- --------------------- --------------------- --------------------------
  \--bg-base            #F7F7F7               #1A1A1A               Page background

  \--bg-surface         #FFFFFF               #252525               Cards, panels

  \--bg-elevated        #F0F4F8               #2E2E2E               Dropdowns, tooltips

  \--text-primary       #1E1E1E               #F0F0F0               Body text

  \--text-secondary     #555555               #A0A0A0               Labels, captions

  \--border             #D8E4EE               #3A3A3A               Dividers, table outlines

  \--accent             Brand primary color   Brand primary color   Buttons, active states

  \--status-available   #4CAF50               #4CAF50               Table status

  \--status-reserved    #FFC107               #FFC107               Table status

  \--status-occupied    #F44336               #F44336               Table status
  --------------------------------------------------------------------------------------------

*Dark mode is the default for hostess and gate checker accounts. Managers and admins default to light mode. User preference is stored in the user profile and persisted across sessions.*

**17.3 Typography**

  -----------------------------------------------------------------------------------------------------------
  **Usage**                       **Font**                   **Size**         **Weight**
  ------------------------------- -------------------------- ---------------- -------------------------------
  Page headings                   Inter                      24--32px         700 Bold

  Section labels                  Inter                      13px uppercase   600 SemiBold + letter-spacing

  Body text                       Inter                      14px             400 Regular

  Table number / key data         Inter Mono / Roboto Mono   13px             500 Medium

  Status badges                   Inter                      11px uppercase   700 Bold

  Guest name (reservation card)   Inter                      16px             600 SemiBold
  -----------------------------------------------------------------------------------------------------------

**17.4 Key UX Principles**

-   Three-tap rule: any primary hostess action (create, seat, check-in) must be reachable in three interactions or fewer from the floor map.

-   Keyboard shortcuts: power users can press \'N\' for new reservation, \'W\' for waitlist, \'G\' for guest search, \'/\' for command palette.

-   Optimistic UI: table status changes appear instantly on the canvas before the API response; rolled back on error.

-   Mobile-responsive: Gate Checker view is fully optimized for a 7-inch tablet held in portrait mode.

-   Error states: network errors show a persistent banner, not a modal --- staff must continue working during brief outages.

**18. Security Architecture**

  -------------------------------------------------------------------------------------------------------------------------------------------------------------
  **Security Layer**       **Implementation**
  ------------------------ ------------------------------------------------------------------------------------------------------------------------------------
  Authentication           JWT access token (15-min expiry) + Refresh token (7-day, HTTP-only cookie)

  Authorization            ASP.NET Core Policy middleware --- per-endpoint role + outlet scope checks

  Password storage         bcrypt with work factor 12 --- never stored in plaintext

  Transport security       HTTPS enforced even on local network via internal SSL certificate (Let\'s Encrypt or self-signed with trust anchor on all devices)

  Audit logging            Every create/update/delete/status-change writes to audit_logs with old+new JSON snapshots

  Rate limiting            ASP.NET Core RateLimiter middleware --- per-user 100 req/min; prevents brute-force on login

  Input validation         FluentValidation on all API inputs; parameterized queries everywhere (no raw SQL concatenation)

  CORS                     Locked to reserva.local origin only --- no public internet access

  Sensitive data masking   Guest phone numbers partially masked in log entries (e.g. +971-5X-XXXXX-34)
  -------------------------------------------------------------------------------------------------------------------------------------------------------------

**19. IIS Deployment Configuration**

**19.1 Server Setup**

  -----------------------------------------------------------------------------------------------------------------
  **Component**     **Requirement**
  ----------------- -----------------------------------------------------------------------------------------------
  OS                Windows Server 2022 (recommended) or 2019

  IIS               IIS 10 with ASP.NET Core Hosting Bundle installed

  Runtime           .NET 8 Hosting Bundle (includes ASP.NET Core Module v2)

  Node.js           Node 20 LTS --- only for build pipeline; not required at runtime

  PostgreSQL        PostgreSQL 16 installed as Windows service; data directory on a separate drive

  SSL               Internal certificate bound to reserva.local; trusted root pushed to all staff devices via GPO
  -----------------------------------------------------------------------------------------------------------------

**19.2 IIS Site Structure**

IIS Manager

└── Sites

├── reserva.local (port 443)

│ ├── / → wwwroot/react-build (React SPA static files)

│ └── /api → Reverse Proxy → localhost:5000 (ASP.NET Core API)

│ └── /hubs → Reverse Proxy → localhost:5000 (SignalR WebSocket)

└── Application Pool: ReservaPool (.NET CLR: No Managed Code)

*The React SPA requires a URL rewrite rule so that all paths (e.g. /floor, /guests) redirect to index.html. Install IIS URL Rewrite Module and add the standard catch-all rule to web.config.*

**19.3 Environment Variables**

Sensitive config is stored in Windows Environment Variables or a secrets file, never in appsettings.json committed to source control:

-   ConnectionStrings\_\_DefaultConnection --- PostgreSQL connection string

-   Jwt\_\_SecretKey --- 256-bit random key for JWT signing

-   Notifications\_\_SmsProvider\_\_ApiKey --- SMS gateway key

-   Notifications\_\_Email\_\_SmtpPassword --- email relay credentials

**20. Development Roadmap**

**Phase 1 --- Foundation (Weeks 1--6)**

  ------------------------------------------------------------------------------------------------------------------------------------------------------------
  **Sprint**   **Deliverables**
  ------------ -----------------------------------------------------------------------------------------------------------------------------------------------
  S1--2        Project scaffold: React + Vite + TS, ASP.NET Core 8 API, PostgreSQL schema (Groups A--C), EF Core migrations, JWT auth, basic role middleware

  S3--4        RBAC implementation, user management UI (Admin), outlet/floor/table CRUD, Konva.js canvas MVP with static table rendering

  S5--6        Reservation CRUD (create/edit/cancel), conflict detection, turnover matrix, reservation list view, confirmation code generation
  ------------------------------------------------------------------------------------------------------------------------------------------------------------

**Phase 2 --- Core Operations (Weeks 7--12)**

  -----------------------------------------------------------------------------------------------------------------------------
  **Sprint**   **Deliverables**
  ------------ ----------------------------------------------------------------------------------------------------------------
  S7--8        Real-time SignalR hub, table status broadcast, canvas live-color updates, optimistic UI, reconnection strategy

  S9--10       Waitlist module, drag-to-seat on canvas, estimated wait calculation, waitlist notifications

  S11--12      Gate Checker module, QR code check-in, VIP arrival alert, full reservation lifecycle state machine
  -----------------------------------------------------------------------------------------------------------------------------

**Phase 3 --- Intelligence & Guest CRM (Weeks 13--18)**

  -------------------------------------------------------------------------------------------------------------------------
  **Sprint**   **Deliverables**
  ------------ ------------------------------------------------------------------------------------------------------------
  S13--14      Table optimization algorithm, pacing system, availability endpoint, fit-score API

  S15--16      Guest CRM (tags, notes, dietary, VIP tiers), birthday reminders, guest lookup with fuzzy search

  S17--18      Table combination logic, timeline view, layout editor (drag/resize/rotate tables, background image upload)
  -------------------------------------------------------------------------------------------------------------------------

**Phase 4 --- Analytics, Notifications & Polish (Weeks 19--24)**

  -----------------------------------------------------------------------------------------------------------------------------
  **Sprint**   **Deliverables**
  ------------ ----------------------------------------------------------------------------------------------------------------
  S19--20      SMS/email notification system, template management, multi-language (AR/EN) support

  S21--22      Analytics dashboard, chart components, CSV/PDF export, scheduled reports

  S23--24      Dark mode, keyboard shortcuts, mobile optimization for gate tablet, performance audit, security hardening, UAT
  -----------------------------------------------------------------------------------------------------------------------------

**21. Architectural Decisions & Gap Analysis**

  ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  **Gap / Question**                                    **Decision Made**                                                                                                                           **Rationale**
  ----------------------------------------------------- ------------------------------------------------------------------------------------------------------------------------------------------- -------------------------------------------------------------------------------------
  How does the brand theme inject into the UI?          CSS custom properties (\--color-primary, \--color-accent) applied at the app root from the JWT brand payload on login                       Zero re-render cost; works across all components; no theme switching library needed

  How are table positions persisted?                    PATCH /api/tables/{id}/position endpoint called on every dragend event (debounced 500ms)                                                    Immediate persistence without a full table save; prevents position loss on crash

  What prevents double-booking under race conditions?   PostgreSQL advisory lock per table_id acquired before the conflict check INSERT transaction                                                 Handles concurrent hostess clicks on the same table within milliseconds

  How does offline-first work on a LAN?                 React Query stale-while-revalidate + IndexedDB cache for read data; mutation queue with retry for offline writes                            Smooth degradation during brief Wi-Fi drops without losing work

  Customer-facing online booking?                       Separate public route at /book (no auth required). Calls same availability + reservation APIs. Skips floor map; shows time slots only       Mirrors OpenTable/Resy customer experience; no duplicate logic

  How are deposits collected?                           Payment link generated via Stripe or HyperPay (MENA) sent in confirmation email; webhook updates payment_status on success                  No card data touches the local server; PCI scope eliminated

  Multi-language UI?                                    i18next with AR/EN JSON files; RTL layout via dir=\'rtl\' on root when Arabic is active; all date/number formatting via Intl API            Full RTL support required for Arabic-speaking staff

  How is the floor background image stored?             Uploaded to a local file share (\\\\server\\reserva-assets\\) served by IIS as static content; path stored in floors.background_image_url   No external CDN dependency; fully local
  ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------

*End of Specification --- RESERVA v1.0*

Confidential --- Internal Use Only
