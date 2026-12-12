# Implementation status — Phase 1

Legend: **Done** = built and exercised (test or browser run noted) · **Built** = built, not individually re-run in a browser this round · **Partial** = works with a stated gap.

Checks actually run (9 Dec 2026): 31 automated rule/routing tests pass; typecheck clean; browser runs covered the customer → owner → staff → customer review journey (earlier round) and, this round, password reset, owner dashboard chart, settings tabs (weekday hours + breaks, photo add/reorder), part-day block add/remove, public weekday hours, and no horizontal overflow at 360 and 768 px on owner settings/holidays/dashboard. A second run covered owner onboarding through submission, a simulated staff invitation and that person's sign-in, the staff schedule page, leave request and withdrawal, admin approval filters and application review, and no overflow at 390 and 1440 px on staff leave and the recovery pages. No Lighthouse numbers were measured. Not published.

## Public / auth

| #   | Screen                    | Status | Notes                                                                                                                                                                    |
| --- | ------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | Landing                   | Built  | Search suggestions, categories, featured salons, FAQ.                                                                                                                    |
| 2   | Discovery                 | Done   | URL-synced filters, sort, load more; search/pagination tested earlier.                                                                                                   |
| 3   | Salon detail              | Done   | Real saved gallery, weekday hours with today highlighted, breaks, optional contact. Partial: no review pagination or rating distribution; no map (directions link only). |
| 4   | Login                     | Done   | Role redirect, safe return path, demo shortcuts in mock mode only.                                                                                                       |
| 5   | Register (customer/owner) | Built  | Validation and consent.                                                                                                                                                  |
| 6   | Verify email              | Built  | Simulated; resend and expired-link states are previews, no token exists.                                                                                                 |
| 7   | Forgot / reset password   | Done   | Generic non-enumerating messages; reset is simulated without a token (mock only).                                                                                        |

## Customer

| #     | Screen                        | Status | Notes                                                                                     |
| ----- | ----------------------------- | ------ | ----------------------------------------------------------------------------------------- |
| 8–11  | Booking wizard + confirmation | Done   | Multi-service, any/specific staff, conflict handling.                                     |
| 12–13 | My bookings + detail          | Done   | Cancel, one reschedule, review after completion.                                          |
| 14    | Profile                       | Built  | Deletion is recorded as a support request.                                                |
| 15    | Notifications                 | Built  | Read / read-all persisted (tested in rules).                                              |
| 16    | Support                       | Built  | Optional related appointment. Partial: no separate ticket detail page; history is inline. |

## Owner

| #   | Screen         | Status  | Notes                                                                                                                                                                                                 |
| --- | -------------- | ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 17  | Onboarding     | Done    | Six steps: business, location, photos, hours, verification notice, review. No documents are collected by design.                                                                                      |
| 18  | Approval       | Built   | Timeline, admin reason, edit and resubmit.                                                                                                                                                            |
| 19  | Dashboard      | Done    | KPIs, setup checklist, 7-day chart from real appointments.                                                                                                                                            |
| 20  | Calendar       | Partial | Day/week agenda, previous/next/today, staff and status filters, blocks shown. No time grid with staff columns, no current-time line, no drag and drop, no polling (same-browser updates are instant). |
| 21  | Booking detail | Done    | Lifecycle actions, reassign, history.                                                                                                                                                                 |
| 22  | Walk-ins       | Done    | Shares capacity with online bookings (tested).                                                                                                                                                        |
| 23  | Staff          | Done    | Simulated invitation creates a demo staff sign-in (tested in rules).                                                                                                                                  |
| 24  | Staff schedule | Done    | Weekly hours and one break per day, copy day, leave list, upcoming appointments. Whole hours only.                                                                                                    |
| 25  | Services       | Built   | Search, add/edit/deactivate. Partial: no category/active filter; staff assignment is done from the staff editor.                                                                                      |
| 26  | Holidays       | Done    | Full-day or part-day, conflict preview blocks applying, edit and remove, leave approvals.                                                                                                             |
| 27  | Settings       | Done    | Tabs: profile, photos (preset or upload ≤3 MB, reorder, delete), hours, booking rules; public preview link; unsaved-changes notice (no navigation guard).                                             |
| 28  | Reviews        | Built   | Rating summary, rating filter, report through support.                                                                                                                                                |

## Staff

| #   | Screen         | Status | Notes                                                                                   |
| --- | -------------- | ------ | --------------------------------------------------------------------------------------- |
| 29  | Dashboard      | Done   | Own bookings only (tested).                                                             |
| 30  | Booking detail | Done   | Check-in code, start, complete, no-show after grace.                                    |
| 31  | Leave          | Done   | Full-day requests with conflicts; withdraw while pending. Partial: no part-day request. |
| 32  | Profile        | Built  |                                                                                         |

## Admin

| #   | Screen             | Status | Notes                                                                                                                     |
| --- | ------------------ | ------ | ------------------------------------------------------------------------------------------------------------------------- |
| 33  | Dashboard          | Built  | No date filter.                                                                                                           |
| 34  | Approvals          | Done   | Search, status and type filters, pagination.                                                                              |
| 35  | Application review | Done   | Hours, photo count, decisions with reasons and history (tested in rules).                                                 |
| 36  | Salons             | Built  | Search, status/type filters, suspend/reactivate with reason. Uses the review page instead of a drawer.                    |
| 37  | Users              | Built  | Self-lockout prevented (tested).                                                                                          |
| 38  | Operations         | Built  | Bookings with status and salon filters, tickets with resolution, review moderation. No ticket assignment, no date filter. |

Shared 403, 404, session-expired and unexpected-error views: Built.

## Known limitations

- Hours and breaks use whole hours; one break per day.
- Uploaded photos live in this browser's storage; many large uploads can fill it.
- Async skeleton/error/retry states exist on discovery; workspace screens read the local store directly and show empty states only.
- Simulated latency/failure switches are not provided.
- HTTP mode: discovery and availability call the API; every other operation fails explicitly until the Spring Boot contracts exist. Token refresh, CSRF and CORS handling are not built.
- Acceptance items not re-run in a browser: image-failure fallback, keyboard-only form pass, full dead-link sweep, 390 and 1440 px on the new screens.
