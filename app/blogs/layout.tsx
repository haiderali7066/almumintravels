import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Blog & Travel Guides",
  description:
    "Read practical Umrah guides, Hajj preparation tips, Ziyarat histories, and UK pilgrim travel advice from Al Mumin Travels UK.",
  alternates: {
    canonical: "/blogs",
  },
  openGraph: {
    title: "Blog & Travel Guides | Al Mumin Travels UK",
    description:
      "Practical Umrah checklists, Hajj advice, Ziyarat guides, and halal travel tips for UK pilgrims.",
    url: "/blogs",
    images: ["/kaaba-pilgrims-holy-mosque.jpg"],
  },
  twitter: {
    card: "summary_large_image",
    title: "Blog & Travel Guides | Al Mumin Travels UK",
    description:
      "Practical Umrah checklists, Hajj advice, Ziyarat guides, and halal travel tips for UK pilgrims.",
    images: ["/kaaba-pilgrims-holy-mosque.jpg"],
  },
};

export default function BlogsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
