# API contract and mock-to-real guide

Proposed contracts, relative to `/api/v1`. Nothing here asserts the Spring Boot service exists yet.

## Modes

- `VITE_DATA_MODE=mock` (default): `src/lib/api/client.ts` runs commands through the rule engine in `src/mocks/engine.ts` and persists one synthetic store in this browser.
- `VITE_DATA_MODE=http`: the same adapter calls `VITE_API_BASE_URL`. It never reads the synthetic store. Today only `GET /shops` and `GET /shops/{id}/availability` are wired; every other operation throws `NOT_SUPPORTED`.

## Conventions

- Pages: `{items,page,size,totalElements,hasNext}`. Errors: `{code,message,fieldErrors,traceId}`.
- Money: integer paise in the frontend types; map from the API's decimal INR in the adapter.
- Timestamps: ISO 8601 with offset; display in Asia/Kolkata.
- `POST /bookings` sends an `Idempotency-Key` (the mock uses the `intent` id). On 409 the UI refreshes slots and keeps the selected services.

## Mock command → endpoint

| Mock command              | Proposed endpoint                                                                                                          |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| login / logout / register | `POST /auth/login`, `/auth/logout`, `/auth/register`, `/auth/register-owner`                                               |
| resetPassword             | `POST /auth/forgot-password`, `/auth/reset-password` (token required in production)                                        |
| book                      | `POST /bookings`; walk-in: `POST /owner/shops/{id}/walk-ins`                                                               |
| transition                | customer: `POST /bookings/{id}/cancel`; owner: `POST /owner/bookings/{id}/accept                                           | reject | cancel`; staff: `POST /staff/bookings/{id}/check-in | start   | complete                                                                                  | no-show` |
| reschedule                | `POST /bookings/{id}/reschedule`                                                                                           |
| reassign                  | `POST /owner/bookings/{id}/reassign`                                                                                       |
| review / moderateReview   | `POST /bookings/{id}/review`, `DELETE /admin/reviews/{id}`                                                                 |
| shopDecision              | admin: `POST /admin/shops/{id}/approve                                                                                     | reject | request-changes                                     | suspend | activate`; owner: `POST /owner/shops/{id}/submit`, `PATCH /owner/shops/{id}/availability` |
| saveShop                  | `POST /owner/shops`, `PATCH /owner/shops/{id}`, `PUT /owner/shops/{id}/hours`, `POST/DELETE /owner/shops/{id}/media`       |
| saveService               | `POST /owner/shops/{id}/services`, `PATCH /owner/services/{id}`                                                            |
| saveStaff                 | `POST /owner/shops/{id}/staff`, `PATCH /owner/staff/{id}`, `PUT /owner/staff/{id}/hours`, `PUT /owner/staff/{id}/services` |
| block / removeBlock       | `POST /owner/shops/{id}/blocks`, `DELETE /owner/shops/{id}/blocks/{blockId}`, `POST /staff/leave`                          |
| profile / password        | `PATCH /users/me`, `PATCH /users/me/password`                                                                              |
| readNotice                | `PATCH /notifications/{id}/read`, `POST /notifications/read-all`                                                           |
| ticket / resolveTicket    | `POST /support/tickets`, `PATCH /admin/support/tickets/{id}`                                                               |
| userStatus                | `PATCH /admin/users/{id}/status`                                                                                           |

## Additional endpoints the UI needs (not agreed)

- Owner check-in/start/complete/no-show on a booking (owners currently share the staff actions).
- Staff leave: list own requests, withdraw; owner approve/reject (`blockDecision`), edit a block.
- Ticket detail and a related-booking field on tickets; review report as a ticket category.
- Weekly hours shape: seven days of `{open,start,end,breakStart,breakEnd}` for shops and staff.
- Listing extensions: comma-separated `area`, `maxDistance` (km), `sort=distance`, service-category and open-now filters, category chips on the card DTO.
- **AI Visit Planner (`POST /api/v1/ai/visit-planner`)**:
  - Request: `{ "prompt": "I have to go to a marriage today evening", "timezone": "Asia/Kolkata", "now": "2026-12-12T10:00:00Z" }`
  - Response: `{ "intent": { "prompt": "...", "occasion": "Marriage / Celebration", "targetDate": "YYYY-MM-DD", "dayLabel": "Today", "timeWindow": "evening", "windowLabel": "Evening (5:00 pm onwards)", "categories": ["Haircut", "Beard", "Facial"], "area": null }, "items": [{ "shop": ShopDTO, "recommendedServices": ServiceDTO[], "matchingSlots": AvailabilitySlotDTO[], "totalMatchingSlots": 8, "targetDate": "YYYY-MM-DD", "reason": "..." }] }`
  - Only salons with open `matchingSlots` on that exact `targetDate` and `timeWindow` should be returned.
- Private document viewing (no documents are collected in the demo).
- Open policy question: whether edits to an approved salon need re-approval.

## Security notes for integration

Role guards in the browser are convenience only. The service must enforce resource ownership, transitions, concurrency, rate limits and upload validation. Keep access tokens in memory with refresh via an HttpOnly cookie; do not store them in browser storage.
