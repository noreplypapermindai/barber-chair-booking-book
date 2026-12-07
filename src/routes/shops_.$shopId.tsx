import { createFileRoute } from "@tanstack/react-router";
import { headFor } from "@/config/head";
import { ShopDetail } from "@/features/public/catalog";
export const Route = createFileRoute("/shops_/$shopId")({ head: () => headFor("Salon services, team & hours"), component: Page });
function Page() { const {shopId}=Route.useParams(); return <ShopDetail id={Number(shopId)}/>; }
