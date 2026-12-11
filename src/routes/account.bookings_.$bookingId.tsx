// Page address: /account/bookings/$bookingId
// This file only connects the address to its screen; the screen itself lives in src/features.
// `guard` lets in only signed-in users with the right role.
import { createFileRoute } from "@tanstack/react-router";
import { headFor } from "@/config/head";
import { Appointment } from "@/features/workspace/appointment";
import { guard } from "@/features/auth/auth";
export const Route = createFileRoute("/account/bookings_/$bookingId")({
  head: () => headFor("Account appointment details"),
  ssr: false,
  beforeLoad: ({ location }) => guard("CUSTOMER", location.href),
  component: Page,
});
function Page() {
  const { bookingId } = Route.useParams();
  return <Appointment id={bookingId} />;
}
