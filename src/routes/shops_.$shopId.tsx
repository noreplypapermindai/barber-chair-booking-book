// Page address: /shops/$shopId
// This file only connects the address to its screen; the screen itself lives in src/features.
import { createFileRoute } from "@tanstack/react-router";
import { headFor } from "@/config/head";
import { ShopDetail } from "@/features/public/catalog";
export const Route = createFileRoute("/shops_/$shopId")({
  head: () => headFor("Salon services, team & hours"),
  component: Page,
});
function Page() {
  const { shopId } = Route.useParams();
  return <ShopDetail id={Number(shopId)} />;
}
