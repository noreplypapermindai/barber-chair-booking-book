// Page address: /owner/staff/$staffId/schedule
// This file only connects the address to its screen; the screen itself lives in src/features.
// `guard` lets in only signed-in users with the right role.
import { createFileRoute } from "@tanstack/react-router";
import { headFor } from "@/config/head";
import { Owner } from "@/features/workspace/owner";
import { guard } from "@/features/auth/auth";
export const Route = createFileRoute("/owner/staff_/$staffId/schedule")({
  head: () => headFor("Staff schedule editor"),
  ssr: false,
  beforeLoad: ({ location }) => guard("OWNER", location.href),
  component: Page,
});
function Page() {
  const { staffId } = Route.useParams();
  return <Owner view="schedule" staffId={Number(staffId)} />;
}
