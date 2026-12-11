// Page address: /booking/$shopId/services
// This file only connects the address to its screen; the screen itself lives in src/features.
import { createFileRoute } from "@tanstack/react-router";
import { headFor } from "@/config/head";
import { Wizard } from "@/features/booking/wizard";
import { z } from "zod";
export const Route = createFileRoute("/booking/$shopId/services")({
  head: () => headFor("Book an appointment — services"),
  validateSearch: z.object({
    services: z.string().optional(),
    staff: z.coerce.number().optional(),
    date: z.string().optional(),
    start: z.string().optional(),
  }),
  component: Page,
});
function Page() {
  const { shopId } = Route.useParams();
  return <Wizard shopId={Number(shopId)} step="services" search={Route.useSearch()} />;
}
