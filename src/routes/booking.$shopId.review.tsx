// Page address: /booking/$shopId/review
// This file only connects the address to its screen; the screen itself lives in src/features.
// `guard` lets in only signed-in users with the right role.
import { createFileRoute } from "@tanstack/react-router";
import { headFor } from "@/config/head";
import { Wizard } from "@/features/booking/wizard";
import { z } from "zod";
import { guard } from "@/features/auth/auth";
export const Route = createFileRoute("/booking/$shopId/review")({
  head: () => headFor("Book an appointment — review"),
  validateSearch: z.object({
    services: z.string().optional(),
    staff: z.coerce.number().optional(),
    date: z.string().optional(),
    start: z.string().optional(),
  }),
  ssr: false,
  beforeLoad: ({ location }) => guard("CUSTOMER", location.href),
  component: Page,
});
function Page() {
  const { shopId } = Route.useParams();
  return <Wizard shopId={Number(shopId)} step="review" search={Route.useSearch()} />;
}
