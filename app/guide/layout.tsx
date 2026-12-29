import type { Metadata } from "next";
import type React from "react";

export const metadata: Metadata = {
  title: "Hajj & Umrah Step-by-Step Guide",
  description:
    "Prepare for your pilgrimage with our clear step-by-step Hajj and Umrah guide covering Ihram, Tawaf, Sa'y, essential duas, and practical travel tips.",
  alternates: { canonical: "/guide" },
  openGraph: {
    title: "Hajj & Umrah Step-by-Step Guide | Al Mumin Travels UK",
    description:
      "Everything UK pilgrims need to know before departing for Umrah or Hajj — rituals, packing checklist, and spiritual preparation.",
    url: "/guide",
    images: ["/pilgrims-prayer-mosque-spiritual.jpg"],
  },
  twitter: {
    card: "summary_large_image",
    title: "Hajj & Umrah Step-by-Step Guide",
    description:
      "Everything UK pilgrims need to know before departing for Umrah or Hajj — rituals, packing checklist, and spiritual preparation.",
    images: ["/pilgrims-prayer-mosque-spiritual.jpg"],
  },
};

export default function GuideLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
