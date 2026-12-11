// Page address: /admin/dashboard
// This file only connects the address to its screen; the screen itself lives in src/features.
// `guard` lets in only signed-in users with the right role.
import { createFileRoute } from "@tanstack/react-router";
import { headFor } from "@/config/head";
import { Admin } from "@/features/workspace/admin";
import { guard } from "@/features/auth/auth";
export const Route = createFileRoute("/admin/dashboard")({
  head: () => headFor("Admin dashboard"),
  ssr: false,
  beforeLoad: ({ location }) => guard("ADMIN", location.href),
  component: Page,
});
function Page() {
  return <Admin view="dashboard" />;
}
