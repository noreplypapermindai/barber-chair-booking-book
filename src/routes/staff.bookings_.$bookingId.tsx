import { createFileRoute } from "@tanstack/react-router";
import { headFor } from "@/config/head";
import { Appointment } from "@/features/workspace/appointment";
import { guard } from "@/features/auth/auth";
export const Route = createFileRoute("/staff/bookings_/$bookingId")({ head: () => headFor("Staff appointment details"),ssr: false, beforeLoad: ({ location }) => guard("STAFF", location.href), component: Page });
function Page() { const {bookingId}=Route.useParams();return <Appointment id={bookingId}/>; }
