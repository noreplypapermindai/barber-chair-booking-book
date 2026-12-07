import { createFileRoute } from "@tanstack/react-router";
import { headFor } from "@/config/head";
import { Owner } from "@/features/workspace/owner";
import { guard } from "@/features/auth/auth";
export const Route = createFileRoute("/owner/dashboard")({ head: () => headFor("Owner dashboard"),ssr: false, beforeLoad: ({ location }) => guard("OWNER", location.href), component: Page });
function Page() { return <Owner view="dashboard"/>; }
