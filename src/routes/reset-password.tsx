// Page address: /reset-password
// This file only connects the address to its screen; the screen itself lives in src/features.
import { createFileRoute } from "@tanstack/react-router";
import { headFor } from "@/config/head";
import { AuthPage } from "@/features/auth/auth";
export const Route = createFileRoute("/reset-password")({
  head: () => headFor("Reset password"),
  component: Page,
});
function Page() {
  return <AuthPage mode="reset" />;
}
