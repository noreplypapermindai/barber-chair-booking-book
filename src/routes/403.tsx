import { createFileRoute } from "@tanstack/react-router";
import { headFor } from "@/config/head";
import { StatusPage } from "@/features/public/status";
export const Route = createFileRoute("/403")({ head: () => headFor("Workspace access denied"), component: Page });
function Page() { return <StatusPage kind="403"/>; }
