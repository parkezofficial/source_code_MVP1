import { createFileRoute } from "@tanstack/react-router";
import { PullOverApp } from "@/features/pullover/PullOverApp";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "PullOver — Neighborhood Parking" },
      {
        name: "description",
        content: "Find and manage trusted neighborhood parking in Bengaluru with clear cash-only pricing.",
      },
      { property: "og:title", content: "PullOver — Neighborhood Parking" },
      {
        property: "og:description",
        content: "Find and manage trusted neighborhood parking in Bengaluru with clear cash-only pricing.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PullOverApp,
});
