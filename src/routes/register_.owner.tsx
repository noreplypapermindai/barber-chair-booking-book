import { createFileRoute } from "@tanstack/react-router";
import { headFor } from "@/config/head";
import { AuthPage } from "@/features/auth/auth";
export const Route = createFileRoute("/register_/owner")({ head: () => headFor("Create an owner account"), component: Page });
function Page() { return <AuthPage mode="register" owner/>; }
