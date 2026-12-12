# Phase 1 roadmap

- [x] Design system, configurable brand, synthetic persistent store and adapter boundary
- [x] Public discovery, detail, simulated authentication
- [x] Customer booking → owner acceptance → staff completion → review
- [x] Owner, staff, admin and customer workspace screens
- [x] Business-rule tests and cross-role browser checks
- [x] Documentation: docs/routes.md, docs/api-contract.md, docs/implementation-status.md
- [ ] Remaining gaps listed in docs/implementation-status.md (calendar time grid, ticket detail, workspace async states) — next round
- [ ] Production HTTP integration — waits on the Spring Boot contracts
- [x] Code tidy-up: long lines spread out and plain-English comments added (TypeScript kept)
- [ ] Motion: page fade-in, sections that appear on scroll, livelier cards and buttons
- [ ] Live details: open/closed and next free time refresh on their own
- [ ] Interactive pages: quick filters, sliding photo gallery, owner calendar time grid
- Shared online data: declined by the user for now; data stays in this browser until Spring Boot is ready
