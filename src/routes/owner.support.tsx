import { createFileRoute } from "@tanstack/react-router";
import { headFor } from "@/config/head";
import { Account } from "@/features/workspace/customer";
import { guard } from "@/features/auth/auth";
export const Route = createFileRoute("/owner/support")({ head: () => headFor("Owner support"),ssr: false, beforeLoad: ({ location }) => guard("OWNER", location.href), component: Page });
function Page() { return <Account view="support"/>; }
