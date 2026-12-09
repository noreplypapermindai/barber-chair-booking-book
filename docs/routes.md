# Route inventory

All workspace routes are client-rendered and guarded by role (UX only; the service must enforce access).

| Area | Paths |
|---|---|
| Public | `/`, `/shops`, `/shops/:shopId` |
| Auth | `/login`, `/register`, `/register/owner`, `/verify-email`, `/forgot-password`, `/reset-password` |
| Booking (customer) | `/booking/:shopId/services`, `/booking/:shopId/slot`, `/booking/:shopId/review`, `/booking/confirmation/:bookingId` |
| Customer account | `/account/bookings`, `/account/bookings/:bookingId`, `/account/profile`, `/account/notifications`, `/account/support` |
| Owner | `/owner/onboarding`, `/owner/approval`, `/owner/dashboard`, `/owner/calendar`, `/owner/bookings/:bookingId`, `/owner/walk-ins`, `/owner/staff`, `/owner/staff/:staffId/schedule`, `/owner/services`, `/owner/holidays`, `/owner/settings`, `/owner/reviews`, `/owner/profile`, `/owner/support` |
| Staff | `/staff/dashboard`, `/staff/bookings/:bookingId`, `/staff/leave`, `/staff/profile` |
| Admin | `/admin/dashboard`, `/admin/approvals`, `/admin/approvals/:shopId`, `/admin/shops`, `/admin/users`, `/admin/operations` |
| Status | `/403`, `/404`, `/session-expired`, `/unexpected-error` |

Route files live in `src/routes` (file-based TanStack routes) and only mount a screen from `src/features`. Deep links and reloads are served by the framework host; no separate SPA fallback file is needed there.
