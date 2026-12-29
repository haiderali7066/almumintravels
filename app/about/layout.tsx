import type { Metadata } from "next";
import type React from "react";

export const metadata: Metadata = {
  title: "About Us – Trusted UK Islamic Travel Agency",
  description:
    "Learn about Al Mumin Travels UK. Over 15 years of experience helping 5,000+ UK pilgrims perform Hajj and Umrah with integrity, care, and 24/7 support.",
  alternates: { canonical: "/about" },
  openGraph: {
    title: "About Us | Al Mumin Travels UK",
    description:
      "Trusted UK-based Hajj and Umrah specialists dedicated to transparent pricing, hand-picked Haram-side hotels, and heartfelt pilgrim care.",
    url: "/about",
    images: ["/kaaba-pilgrims-holy-mosque.jpg"],
  },
  twitter: {
    card: "summary_large_image",
    title: "About Us | Al Mumin Travels UK",
    description:
      "Trusted UK-based Hajj and Umrah specialists dedicated to transparent pricing, hand-picked Haram-side hotels, and heartfelt pilgrim care.",
    images: ["/kaaba-pilgrims-holy-mosque.jpg"],
  },
};

export default function AboutLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
