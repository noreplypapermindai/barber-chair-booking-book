import { createFileRoute } from "@tanstack/react-router";
import { headFor } from "@/config/head";
import { Account } from "@/features/workspace/customer";
import { guard } from "@/features/auth/auth";
export const Route = createFileRoute("/account/notifications")({ head: () => headFor("My notifications"),ssr: false, beforeLoad: ({ location }) => guard("CUSTOMER", location.href), component: Page });
function Page() { return <Account view="notifications"/>; }
