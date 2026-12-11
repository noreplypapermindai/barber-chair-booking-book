// Builds the browser-tab title and description for a page.

import { brand } from "./brand";
export const headFor = (
  title: string,
  description = `${title} on ${brand.name}, the Jabalpur salon appointment marketplace demonstration.`,
) => ({
  meta: [
    { title: `${title} | ${brand.name}` },
    { name: "description", content: description },
    { property: "og:title", content: `${title} | ${brand.name}` },
    { property: "og:description", content: description },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ],
});
