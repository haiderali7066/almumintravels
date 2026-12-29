import type { Metadata } from "next";
import type React from "react";

export const metadata: Metadata = {
  title: "Umrah Packages UK – 3, 4 & 5-Star Deals",
  description:
    "Explore flexible UK Umrah packages with return flights, Saudi visa processing, Haram-side hotels in Makkah & Madinah, transport, and guided Ziyarat tours.",
  alternates: { canonical: "/umrah-packages" },
  openGraph: {
    title: "Umrah Packages UK – 3, 4 & 5-Star Deals | Al Mumin Travels UK",
    description:
      "Compare 3-star, 4-star, and 5-star Umrah packages from UK airports with flights, visas, hotels, and guided Ziyarat included.",
    url: "/umrah-packages",
    images: ["/kaaba-pilgrims-holy-mosque.jpg"],
  },
  twitter: {
    card: "summary_large_image",
    title: "Umrah Packages UK – 3, 4 & 5-Star Deals",
    description:
      "Compare 3-star, 4-star, and 5-star Umrah packages from UK airports with flights, visas, hotels, and guided Ziyarat included.",
    images: ["/kaaba-pilgrims-holy-mosque.jpg"],
  },
};

export default function UmrahPackagesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
