// Page address: /
// This file only connects the address to its screen; the screen itself lives in src/features.
import { createFileRoute } from "@tanstack/react-router";
import { headFor } from "@/config/head";
import { Home } from "@/features/public/home";
export const Route = createFileRoute("/")({
  head: () => headFor("Salon appointments in Jabalpur"),
  component: Page,
});
function Page() {
  return <Home />;
}
