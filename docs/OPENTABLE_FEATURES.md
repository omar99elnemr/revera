# OpenTable Restaurant Management Platform — Complete Feature Reference

> Comprehensive documentation of all OpenTable restaurant-side features, gathered from OpenTable's official product pages. This serves as the feature blueprint for the Reserva application.

---

## 1. Operations & Service

### 1.1 Reservation Management
- **24/7 Online Bookings** — Guests book through website, OpenTable app, and 600+ affiliate partners at any time
- **Centralized Reservation Book** — Accept and manage online reservations from around the web in one place to plan and manage shifts
- **Real-Time Inventory** — Reservation inventory is always up-to-date, preventing double/overbooking and enabling last-minute bookings
- **Confirmation Codes** — Each reservation gets a unique confirmation code for reference
- **Reservation Statuses** — Requested → Confirmed → Seated → Completed / Cancelled / No-Show
- **Source Tracking** — Track where each reservation came from (Online, Phone, Walk-in, Hostess, Third Party, VIP)
- **Special Requests & Notes** — Capture guest special requests and internal staff notes per reservation
- **Deposits & Credit Card Holds** — Ask for deposits or credit cards to secure reservations and reduce no-shows/late cancellations
- **Custom Booking Widget** — Embeddable widget for the restaurant's own website

### 1.2 Table Management
- **Custom Floor Plans** — Design dining room layouts with drag-and-drop table placement
- **Table Shapes & Types** — Round, Square, Rectangle, Booth, High-Top, Bar, Counter, Patio
- **Table Statuses** — Available, Reserved, Occupied, Blocked (real-time status tracking)
- **Table Assignment Recommendations** — Smart suggestions to maximize dining room utilization
- **Server Section Assignment** — Assign tables to specific servers for balanced workload
- **Drag-to-Reposition** — Move tables on the floor plan in edit mode
- **Combinable Tables** — Mark tables that can be combined for larger parties
- **POS Auto Table Statusing** — Automatically update table status based on POS activity (e.g., check opened = Occupied, check closed = Available)
- **Turn-Time Analysis** — Track how long tables are occupied to optimize turnover

### 1.3 Floor Plan Management
- **Multiple Floors/Rooms** — Support for multiple dining areas (main floor, patio, private rooms, bar)
- **Floor Naming & Ordering** — Rename and reorder floors
- **Canvas Customization** — Adjustable canvas size per floor
- **Background Images** — Upload dining room blueprints as background
- **Grid Snapping** — Snap tables to grid for clean layouts

### 1.4 Shift Planning & Availability Controls
- **Shift Configuration** — Define opening/closing times, shift segments (lunch, dinner)
- **Booking Rules per Shift Segment** — Different rules for beginning, middle, and end of each shift
- **Cover Pacing** — Control the flow of reservations with cover pacing (max covers per time slot)
- **Large Party Controls** — Define what a "large party" means (e.g., 6+), decide when to accept them
- **Online Seat Allocation** — Choose how many seats to make available online vs. hold for walk-ins
- **Table Type Booking** — Make bar, counter, high-tops, patio reservable online with clear guest expectations
- **Slot Duration** — Configurable time slot intervals
- **Buffer Time** — Set buffer between reservations for table turnover

### 1.5 Waitlist Management
- **In-House Waitlist** — Add walk-in guests to the waitlist at the host stand
- **Online Waitlist** — Guests join the waitlist remotely before arriving
- **SMS Notifications** — Text guests when their table is ready
- **Estimated Wait Quotes** — Auto-calculated based on current dining room state
- **Adjustable Wait Quotes** — Staff can manually adjust estimates
- **Real-Time Place in Line** — Guests see their position in the queue
- **Party Size Limits** — Configurable min/max party sizes for waitlist
- **Waitlist On/Off Toggle** — Quickly pause online waitlist availability
- **Waitlist → Reservation Conversion** — Seat waitlist guests and convert to a reservation record

### 1.6 Walk-In Management
- **Quick Walk-In Entry** — Rapidly add walk-in guests with name, party size, table assignment
- **Immediate Seating** — Assign tables and seat walk-in guests instantly
- **Walk-In Tracking** — All walk-ins tracked as reservations with source = "WalkIn"

---

## 2. Guest Relationship Management (CRM)

### 2.1 Guest Profiles
- **Automatic Profile Generation** — Guest profiles created from reservations, enriched over time
- **360° Guest View** — Habits, preferences, visit history, and spend data in one place
- **Contact Information** — Name, phone, email, birthday
- **VIP Status Levels** — None, Silver, Gold, Platinum (auto or manual tagging)
- **Seating Preferences** — Window, Bar, Booth, Patio, No Preference
- **Dietary Restrictions** — Allergies, dietary needs (gluten-free, vegan, etc.)
- **Custom Tags** — Free-form tags for guest categorization (e.g., "Wine Lover", "Birthday Upcoming")
- **Guest Notes** — Free-text notes accessible to all staff
- **Photo/Avatar** — Guest photos for recognition
- **Visit Statistics** — Total visits, no-show count, last visit date, lifetime spend
- **OpenTable Network Search** — Search the entire OpenTable guest network when making bookings for richer profiles

### 2.2 Auto-Tagging & Insights
- **Auto-Tag Rules** — Set rules to automatically tag frequent guests and biggest spenders
- **Behavior-Based Identification** — Recognize guests by average spend, most-ordered items, visit frequency
- **Pre-Shift Reports** — Automated reports before each shift with key guest intel (VIPs arriving, birthdays, preferences)

### 2.3 Guest Communications
- **Direct Messaging** — Contact guests about their visit from one central place
- **Custom SMS Messages** — Confirm preferences, update waitlist, prep for special occasions
- **Reservation Confirmations** — Customizable confirmation and reminder emails/texts
- **Post-Dining Surveys** — Custom surveys sent after dining to capture feedback
- **Email Campaigns** — Automated and one-time email campaigns based on guest segments

### 2.4 Guestbook Management
- **Duplicate Detection** — Identify and merge duplicate profiles
- **Profile Cleanup** — Filter out, hide, and remove outdated profiles
- **Guest Search & Filtering** — Search by name, phone, email, tags, VIP status

---

## 3. Marketing & Revenue

### 3.1 Visibility & Discovery
- **OpenTable Network** — Exposure to millions of diners actively searching for restaurants
- **Display Advertising** — Automatic opt-in to display ads, social media marketing
- **Local Events** — Participate in local events to showcase offerings
- **Custom Restaurant Profile** — Manage presence with location, menu, photos, hours

### 3.2 Campaigns & Promotions
- **Boost Campaigns** — Pay-per-cover campaigns to drive more bookings during specific times
- **Targeted Campaigns** — Target first-timers, same-day bookers, or specific segments
- **Bonus Points** — Offer up to 10× OpenTable reward points to fill off-peak times
- **Marketing ROI Tracking** — Track which campaigns drive seated covers, not just clicks
- **Ad Platform Integration** — Connect Google, Meta, and other ad platforms to the booking widget

### 3.3 Email Marketing
- **Automated Email Campaigns** — Trigger emails based on guest visit patterns and preferences
- **One-Time Emails** — Send to specific guest segments
- **Campaign Performance Tracking** — Measure open rates, click-through, and conversion to covers
- **Customizable Templates** — Brand-consistent email design

---

## 4. Analytics & Reporting

### 4.1 Shift & Operations Reports
- **Shift Overview** — Prep staff for upcoming shifts, review past shift performance
- **Covers Report** — View upcoming and historical cover counts; printable for team sharing
- **Shift Revenue** — Real-time snapshot of shift revenue, track spend across reservations
- **Performance Visibility** — Uncover gaps in performance for quick action

### 4.2 Revenue & Capacity
- **POS Revenue Integration** — Track diner spend and revenue through POS integration
- **Capacity Maximization** — Identify opportunities across entire shifts, not just peak
- **Turn-Time Optimization** — Analyze and optimize turn times to seat more guests
- **Slow Time Analysis** — Understand slow days/times to invest in targeted marketing

### 4.3 Benchmarking & Trends
- **Local Benchmarking** — Compare performance to similar local restaurants (min. 25 in set)
- **Key Metrics Comparison** — Seated guest activity, spend, reviews, no-shows
- **Local Dining Trends** — Monitor local dining habits and emerging trends
- **State of the Industry Dashboard** — High-level snapshot of dining trends across the network

### 4.4 Guest Reports
- **Weekly Guest Reports** — Deep understanding of who's visiting
- **Source Breakdown** — Reservation sources (Online, Phone, Walk-in, etc.)
- **No-Show & Cancellation Rates** — Track reliability metrics
- **Top Guests** — Ranked by visits, spend, covers
- **Day-of-Week Analysis** — Identify busiest/slowest days
- **Hourly Distribution** — Peak hours and shoulder times
- **Table Utilization** — Bookings per table, identify under/over-used tables

### 4.5 Staff Reports
- **Staff Scorecards** — Objective view of each server's performance (feedback, covers, check averages)

---

## 5. Experiences & Commerce

### 5.1 Experiences (Events)
- **Custom Experiences** — Chef's tables, tasting menus, themed dinners, ticketed events
- **Flexible Configuration** — Customize turn times, ticket prices, availability
- **Prepaid Bookings** — Require prepayment to reduce no-shows and secure revenue upfront
- **Per-Person Pricing** — Standard, kids, seasonal pricing tiers
- **Experience Marketing** — Featured on OpenTable lists, collections, guides
- **Booking Widget Integration** — Accept experience reservations from restaurant's website

### 5.2 Add-Ons & Upsells
- **Reservation Add-Ons** — Wine pairings, caviar service, pre-dinner drinks
- **Pre-Order Menus** — Guests pre-order party-size-specific or seasonal menus
- **Restaurant Merch** — Sell branded items as add-ons

### 5.3 Private Dining
- **Venue Marketing** — Promote private dining spaces across OpenTable's high-traffic pages
- **Group Booking Management** — Handle large party bookings and private events
- **Lead Generation** — Attract high-intent leads for events and private dining

### 5.4 Membership Programs
- **Custom Loyalty Programs** — Create and manage membership programs on OpenTable
- **Flexible Rewards** — Monetary and experiential rewards, customizable to brand

---

## 6. Mobile (Owner App)

### 6.1 Reservation Management
- **Make Reservations** — Create and edit bookings on the go
- **View Upcoming** — See all upcoming reservations and shift details
- **Guest Notes & Tags** — Add notes and tags from mobile

### 6.2 Notifications
- **New Bookings** — Push notifications for new reservations
- **Reservation Changes** — Alerts for modifications or cancellations
- **VIP Alerts** — Notification when VIP guests arrive or are seated

### 6.3 Analytics
- **Cover Trends** — View cover statistics and trends
- **Quick Stats** — At-a-glance performance metrics
- **Campaign Management** — Start marketing campaigns from mobile

### 6.4 Waitlist
- **Monitor Waitlist** — View and manage the waitlist remotely
- **Dietary Restrictions** — Track special requests and restrictions

---

## 7. Integrations

- **POS Integration** — Automatic table statusing, revenue tracking, order insights
- **300+ Partner Integrations** — CRM, marketing, analytics, payment, and operations tools
- **Google / Meta Ads** — Track ad-to-reservation conversion
- **Affiliate Network** — 600+ booking affiliate partners

---

## 8. Review & Reputation Management

- **Aggregated Reviews** — Manage reviews from multiple sites in one place
- **Verified Reviews** — 136M+ verified reviews from actual diners
- **Review Analysis** — Sentiment analysis and trend identification
- **Post-Dining Surveys** — Custom surveys to capture direct feedback
- **Competitive Benchmarking** — Review score comparison with local restaurants

---

## 9. Gap Analysis — Reserva vs. OpenTable

### ✅ Implemented in Reserva
| Feature | Status |
|---------|--------|
| Reservation CRUD (create, list, status changes) | ✅ |
| Table management (floor plan, shapes, drag, edit) | ✅ |
| Multiple floors with rename | ✅ |
| Guest profiles (name, phone, email, VIP, tags, dietary) | ✅ |
| Guest search & filtering | ✅ |
| Waitlist (add, notify, seat, cancel) | ✅ |
| Walk-in quick add | ✅ |
| Dashboard (today's stats, upcoming reservations) | ✅ |
| Reports (covers, hourly, day-of-week, top guests, table util, sources) | ✅ |
| User management (RBAC: Admin, FBManager, OutletManager, Hostess) | ✅ |
| Outlet/restaurant settings | ✅ |
| Confirmation codes | ✅ |
| Table status tracking | ✅ |
| Source tracking (Online, Phone, Walk-in, Hostess, VIP, ThirdParty) | ✅ |
| Timeline view for reservations | ✅ |
| Availability check API | ✅ |
| Turnover matrix (party-size-based duration) | ✅ |

### 🔲 Not Yet Implemented (Backlog, Prioritized)

#### High Priority
| Feature | Notes |
|---------|-------|
| Shift planning & configuration | Define shifts (lunch/dinner), shift-specific rules |
| Cover pacing / max covers per slot | Enforce via availability controls |
| Server section assignment | Assign tables to servers |
| SMS/Email notifications | Reservation confirmations, reminders, waitlist alerts |
| Guest auto-tagging rules | Auto-tag frequent guests, big spenders |
| Pre-shift report | Automated report with VIP arrivals, birthdays, notes |
| Reservation deposits / credit card holds | Combat no-shows |
| POS integration | Auto table statusing, revenue tracking |

#### Medium Priority
| Feature | Notes |
|---------|-------|
| Email marketing campaigns | Automated + one-time campaigns |
| Booking widget (embeddable) | For restaurant's own website |
| Experiences / events | Chef's tables, tasting menus, ticketed events |
| Add-ons & upsells | Wine pairings, pre-order menus |
| Post-dining surveys | Custom feedback forms |
| Staff scorecards | Server performance metrics |
| Review aggregation & management | Multi-source review dashboard |
| Private dining / group events | Large party leads & management |
| Benchmarking / competitive insights | Compare metrics to local market |

#### Lower Priority
| Feature | Notes |
|---------|-------|
| Mobile owner app | Native iOS/Android or PWA |
| Membership / loyalty programs | Custom rewards |
| Background images on floor plans | Upload blueprints |
| Table type categories (Bar, Patio, etc.) | Beyond shape |
| Boost campaigns / marketplace promotions | Pay-per-cover marketing |
| Ad platform conversion tracking | Google/Meta integration |
| Turn-time analytics | Historical turn-time analysis |
| Guest network search | Cross-network profile enrichment |
