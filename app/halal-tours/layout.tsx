import type { Metadata } from "next";
import type React from "react";

export const metadata: Metadata = {
  title: "Halal Tours & Umrah Combo Holidays UK",
  description:
    "Combine your Umrah pilgrimage with family-friendly halal holidays to Dubai, Qatar, Turkey, or Egypt. Flights, visas, hotels, and transfers included.",
  alternates: { canonical: "/halal-tours" },
  openGraph: {
    title: "Halal Tours & Umrah Combo Holidays UK | Al Mumin Travels UK",
    description:
      "Explore Umrah combo packages with Dubai, Qatar, Turkey, and Egypt — all flights, visas, hotels, and guidance arranged.",
    url: "/halal-tours",
    images: ["/3.jpg"],
  },
  twitter: {
    card: "summary_large_image",
    title: "Halal Tours & Umrah Combo Holidays UK",
    description:
      "Explore Umrah combo packages with Dubai, Qatar, Turkey, and Egypt — all flights, visas, hotels, and guidance arranged.",
    images: ["/3.jpg"],
  },
};

export default function HalalToursLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
