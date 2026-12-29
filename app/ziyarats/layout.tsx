import type { Metadata } from "next";
import type React from "react";

export const metadata: Metadata = {
  title: "Ziyarat Tours – Makkah, Madinah, Badr & Taif",
  description:
    "Discover guided Islamic Ziyarat tours in Makkah, Madinah, the Kiswa workshop, Battle of Badr, and Taif Valley with knowledgeable UK-based guides.",
  alternates: { canonical: "/ziyarats" },
  openGraph: {
    title: "Ziyarat Tours – Makkah, Madinah, Badr & Taif | Al Mumin Travels UK",
    description:
      "Visit historic Islamic landmarks including Jabal al-Noor, Masjid Quba, Battle of Badr, and Taif Valley on our guided Ziyarat tours.",
    url: "/ziyarats",
    images: ["/pilgrims-prayer-mosque-spiritual.jpg"],
  },
  twitter: {
    card: "summary_large_image",
    title: "Ziyarat Tours – Makkah, Madinah, Badr & Taif",
    description:
      "Visit historic Islamic landmarks including Jabal al-Noor, Masjid Quba, Battle of Badr, and Taif Valley on our guided Ziyarat tours.",
    images: ["/pilgrims-prayer-mosque-spiritual.jpg"],
  },
};

export default function ZiyaratsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
