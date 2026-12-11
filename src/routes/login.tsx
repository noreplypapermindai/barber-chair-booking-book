// Page address: /login
// This file only connects the address to its screen; the screen itself lives in src/features.
import { createFileRoute } from "@tanstack/react-router";
import { headFor } from "@/config/head";
import { AuthPage } from "@/features/auth/auth";
export const Route = createFileRoute("/login")({
  head: () => headFor("Sign in"),
  validateSearch: (s: Record<string, unknown>): { next?: string } =>
    typeof s["next"] === "string" ? { next: s["next"] } : {},
  component: Page,
});
function Page() {
  const { next } = Route.useSearch();
  return <AuthPage mode="login" {...(next ? { next } : {})} />;
}
