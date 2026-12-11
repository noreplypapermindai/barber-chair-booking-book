// Page address: /shops
// This file only connects the address to its screen; the screen itself lives in src/features.
import { createFileRoute } from "@tanstack/react-router";
import { headFor } from "@/config/head";
import { Discovery } from "@/features/public/catalog";
import { z } from "zod";
export const Route = createFileRoute("/shops")({
  head: () => headFor("Explore salons"),
  validateSearch: z.object({
    q: z.string().optional(),
    area: z.string().optional(),
    type: z.string().optional(),
    category: z.string().optional(),
    rating: z.coerce.number().optional(),
    maxPrice: z.coerce.number().optional(),
    open: z.coerce.boolean().optional(),
    sort: z.string().optional(),
    page: z.coerce.number().optional(),
  }),
  component: Page,
});
function Page() {
  return <Discovery filters={Route.useSearch()} />;
}
