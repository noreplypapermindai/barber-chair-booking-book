import { createFileRoute } from "@tanstack/react-router";
import { headFor } from "@/config/head";
import { StatusPage } from "@/features/public/status";
export const Route = createFileRoute("/404")({ head: () => headFor("Page not found"), component: Page });
function Page() { return <StatusPage kind="404"/>; }
