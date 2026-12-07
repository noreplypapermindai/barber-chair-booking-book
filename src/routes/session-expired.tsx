import { createFileRoute } from "@tanstack/react-router";
import { headFor } from "@/config/head";
import { StatusPage } from "@/features/public/status";
export const Route = createFileRoute("/session-expired")({ head: () => headFor("Session expired"), component: Page });
function Page() { return <StatusPage kind="session-expired"/>; }
