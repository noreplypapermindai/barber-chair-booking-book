import { createFileRoute } from "@tanstack/react-router";
import { headFor } from "@/config/head";
import { Owner } from "@/features/workspace/owner";
import { guard } from "@/features/auth/auth";
export const Route = createFileRoute("/owner/settings")({ head: () => headFor("Owner settings"),ssr: false, beforeLoad: ({ location }) => guard("OWNER", location.href), component: Page });
function Page() { return <Owner view="settings"/>; }
