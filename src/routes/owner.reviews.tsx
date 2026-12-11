// Page address: /owner/reviews
// This file only connects the address to its screen; the screen itself lives in src/features.
// `guard` lets in only signed-in users with the right role.
import { createFileRoute } from "@tanstack/react-router";
import { headFor } from "@/config/head";
import { Owner } from "@/features/workspace/owner";
import { guard } from "@/features/auth/auth";
export const Route = createFileRoute("/owner/reviews")({
  head: () => headFor("Owner reviews"),
  ssr: false,
  beforeLoad: ({ location }) => guard("OWNER", location.href),
  component: Page,
});
function Page() {
  return <Owner view="reviews" />;
}
