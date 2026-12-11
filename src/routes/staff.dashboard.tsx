// Page address: /staff/dashboard
// This file only connects the address to its screen; the screen itself lives in src/features.
// `guard` lets in only signed-in users with the right role.
import { createFileRoute } from "@tanstack/react-router";
import { headFor } from "@/config/head";
import { StaffPage } from "@/features/workspace/staff";
import { guard } from "@/features/auth/auth";
export const Route = createFileRoute("/staff/dashboard")({
  head: () => headFor("Staff dashboard"),
  ssr: false,
  beforeLoad: ({ location }) => guard("STAFF", location.href),
  component: Page,
});
function Page() {
  return <StaffPage view="dashboard" />;
}
