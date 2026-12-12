# BarberBooking — local frontend demonstration

A Jabalpur multi-role salon marketplace checkpoint. Configurable working brand; warm ivory/charcoal/orange design; synthetic salon images and data; INR and Asia/Kolkata.

## Run

```sh
npm install
npm run dev
npm run build
npm run test -- --maxWorkers=2
```

The Lovable environment uses its existing TanStack Start/Vite hosting and lockfile tooling. TanStack Router is retained rather than introducing React Router or a second bootstrap. Role routes are lazy-split by the existing router plugin. No backend service or credentials are required for mock mode. Use `.env.example` for mode configuration.

## Try the core journey

1. Click **Try the demo → Customer** or use the account shortcuts on Sign in.
2. Open The Gentleman’s Studio; choose Signature haircut and Beard trim & shape.
3. Pick Arjun Patel and an available future time; acknowledge the pay-at-shop notice and confirm.
4. Switch to **Owner**; find the appointment and accept it.
5. Switch to **Customer**; open the appointment and note its check-in code.
6. Switch to **Staff**; check in with the exact code, start and complete the service.
7. Switch back to **Customer**; submit a review and find it on the salon detail page.
8. Try owner walk-ins, admin approvals and suspension, support tickets and notification read state.

## Demo identities

Shortcuts require no typing. Synthetic fixture accounts also accept `Demo123!`:

- customer@demo.local — Aarav Sharma
- owner@demo.local — Rohan Verma, shops 1/3/5
- owner2@demo.local — Priya Mehta, shops 2/4
- staff@demo.local — Arjun Patel, staff 11 at shop 1
- admin@demo.local — administrator

Local signup stores a synthetic password and redirects to an explicitly simulated verification page. No real email is sent; sign in after creating the local profile. Never enter real passwords, identity documents or sensitive personal data. A visibly labeled local demo is not production authentication.

## Data and reset

One versioned localStorage store is shared across routes and role switches. Storage events update same-origin tabs; reset requires confirmation. It is browser-specific, not a shared server. Pending requests reserve staff capacity for a 15-minute approval window; expiry is evaluated on domain mutations. No production concurrency guarantee.

## Rules

Pay at shop only. Integer paise snapshots preserve appointment totals/durations after menu edits. Any available staff must cover every selected service. Proposed defaults: 7-day window, 15-minute grid, 30-minute notice, 5-minute buffer, once-only reschedule at least 3 hours ahead, 15-minute late grace. Admin suspension hides a shop without silently cancelling existing appointments.

## Status and limitations

All 38 screen groups are built. Weekday hours and breaks, photo upload/reorder, part-day blocks with edit/remove, simulated staff invitations, password reset, a dashboard chart and extra admin filters were added in the second round. Remaining gaps (calendar time grid, ticket detail page, async states on workspace screens, production HTTP integration and others) are listed per screen in `docs/implementation-status.md`, with the checks actually run.

31 logic/routing tests pass and browser runs covered the cross-role booking journey and the newer owner screens. No Lighthouse metrics were measured. The app is not published.

## Hosting

The current target is the existing Lovable TanStack Start host, which resolves file routes and direct deep links; a static SPA host is not configured. If exporting to a static host later, use the platform-approved export and configure history fallback to its generated entry. Do not deploy this source as a raw static directory or replace the framework bootstrap.

## Integration documentation

- `docs/routes.md`: address inventory
- `docs/api-contract.md`: contracts and mock-to-Spring Boot boundary
- `docs/implementation-status.md`: completed, partial and pending acceptance coverage
