import { createFileRoute } from "@tanstack/react-router";
import { headFor } from "@/config/head";
import { AuthPage } from "@/features/auth/auth";
export const Route = createFileRoute("/register")({ head: () => headFor("Create an account"), component: Page });
function Page() { return <AuthPage mode="register"/>; }
