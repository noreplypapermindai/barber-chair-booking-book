// Page address: /account/support
// This file only connects the address to its screen; the screen itself lives in src/features.
// `guard` lets in only signed-in users with the right role.
import { createFileRoute } from "@tanstack/react-router";
import { headFor } from "@/config/head";
import { Account } from "@/features/workspace/customer";
import { guard } from "@/features/auth/auth";
export const Route = createFileRoute("/account/support")({
  head: () => headFor("My support"),
  ssr: false,
  beforeLoad: ({ location }) => guard("CUSTOMER", location.href),
  component: Page,
});
function Page() {
  return <Account view="support" />;
}
