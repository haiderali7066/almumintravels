import type { Metadata } from "next";
import type React from "react";

export const metadata: Metadata = {
  title: "Hajj Packages UK – Guided Pilgrimage Plans",
  description:
    "Book UK Hajj packages featuring Haram-side hotels, return flights, scholarly guidance, pre-Hajj training, ground transfers, and 24/7 pilgrim support.",
  alternates: { canonical: "/hajj-packages" },
  openGraph: {
    title: "Hajj Packages UK – Guided Pilgrimage Plans | Al Mumin Travels UK",
    description:
      "Carefully planned UK Hajj packages with experienced scholars, comfortable hotels in Makkah & Madinah, and full on-ground support.",
    url: "/hajj-packages",
    images: ["/kaaba-pilgrims-holy-mosque.jpg"],
  },
  twitter: {
    card: "summary_large_image",
    title: "Hajj Packages UK – Guided Pilgrimage Plans",
    description:
      "Carefully planned UK Hajj packages with experienced scholars, comfortable hotels in Makkah & Madinah, and full on-ground support.",
    images: ["/kaaba-pilgrims-holy-mosque.jpg"],
  },
};

export default function HajjPackagesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
