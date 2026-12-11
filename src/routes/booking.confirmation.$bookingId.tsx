// Page address: /booking/confirmation/$bookingId
// This file only connects the address to its screen; the screen itself lives in src/features.
// `guard` lets in only signed-in users with the right role.
import { createFileRoute } from "@tanstack/react-router";
import { headFor } from "@/config/head";
import { Confirmation } from "@/features/booking/wizard";
import { guard } from "@/features/auth/auth";
export const Route = createFileRoute("/booking/confirmation/$bookingId")({
  head: () => headFor("Your appointment confirmation"),
  ssr: false,
  beforeLoad: ({ location }) => guard("CUSTOMER", location.href),
  component: Page,
});
function Page() {
  const { bookingId } = Route.useParams();
  return <Confirmation id={bookingId} />;
}
