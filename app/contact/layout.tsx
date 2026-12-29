import type { Metadata } from "next";
import type React from "react";

export const metadata: Metadata = {
  title: "Contact Us – Plan Your Umrah or Hajj",
  description:
    "Get in touch with Al Mumin Travels UK in Leighton Buzzard near London. Call +44 2033 556230, email us, or request a free Hajj or Umrah package quote.",
  alternates: { canonical: "/contact" },
  openGraph: {
    title: "Contact Us | Al Mumin Travels UK",
    description:
      "Speak with our UK pilgrimage specialists for tailored Hajj, Umrah, Ziyarat, and Halal tour quotes.",
    url: "/contact",
    images: ["/kaaba-pilgrims-holy-mosque.jpg"],
  },
  twitter: {
    card: "summary_large_image",
    title: "Contact Us | Al Mumin Travels UK",
    description:
      "Speak with our UK pilgrimage specialists for tailored Hajj, Umrah, Ziyarat, and Halal tour quotes.",
    images: ["/kaaba-pilgrims-holy-mosque.jpg"],
  },
};

export default function ContactLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
