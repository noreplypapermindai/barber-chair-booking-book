<!-- LOVABLE:BEGIN -->

> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.

<!-- LOVABLE:END -->

## Application architecture

- Keep TanStack Start file routes and the existing query provider; the hosted template requires this routing stack rather than React Router or a new SPA bootstrap.
- Route files are thin lazy-split surfaces; business screens live in feature modules so the same domain actions and shared role layouts are reused.
- Keep synthetic browser persistence behind the typed API adapter and validate every mock mutation in the domain engine; route guards alone are not resource authorization.
- HTTP mode must never read or write the synthetic domain store; incomplete production operations must fail explicitly until the Spring Boot contracts are implemented.
- Store all monetary amounts as integer paise and snapshot services into appointments; service edits must not rewrite historical totals or durations.
- Keep colors, typography and layout styles in the shared design system and media in asset pointers; avoid per-screen visual values and binary repository growth.
- Weekly hours are an optional seven-day array (index 0 = Sunday) on shops and staff, with the flat start/end kept as its outer envelope; older saved data without the array must keep working.
