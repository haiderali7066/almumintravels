import type React from "react";
import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import FloatingButtons from "@/components/floating-buttons";
import { EnquiryPopup } from "@/components/enquiryform-popup";
import Script from "next/script";
import { SiteSettingsProvider } from "@/components/site-settings-provider";
import { getSiteSettingsServer } from "@/lib/site-settings-server";

import "./globals.css";

const geist = Geist({
  subsets: ["latin"],
  variable: "--font-geist",
});

const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
});

const SITE_URL =
  process.env.APP_URL?.replace(/\/$/, "") ||
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ||
  "https://almumintravels.co.uk";

const OG_IMAGE = "/kaaba-pilgrims-holy-mosque.jpg";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),

  title: {
    default: "Al Mumin Travels UK | Hajj & Umrah Packages",
    template: "%s | Al Mumin Travels UK",
  },

  description:
    "Book trusted UK Hajj, Umrah, Ziyarat, and Halal tour packages with Al Mumin Travels UK. Flights, Saudi visa processing, Haram-side hotels, and 24/7 support.",

  keywords: [
    "Al Mumin Travels UK",
    "Al Mumin Travels",
    "Umrah Packages UK",
    "Hajj Packages UK",
    "5 Star Umrah Packages UK",
    "4 Star Umrah Packages UK",
    "3 Star Umrah Packages UK",
    "Umrah Packages from London",
    "Cheap Umrah Packages UK",
    "Luxury Hajj Packages UK",
    "Halal Tours UK",
    "Ziyarat Tours Makkah Madinah",
    "Saudi Umrah Visa UK",
    "Makkah Hotels near Haram",
    "Madinah Hotels near Masjid an-Nabawi",
    "Islamic Travel Agency UK",
    "Leighton Buzzard Travel Agency",
  ],

  authors: [
    {
      name: "Al Mumin Travels UK",
      url: SITE_URL,
    },
  ],

  creator: "Al Mumin Travels UK",
  publisher: "Al Mumin Travels UK",

  alternates: {
    canonical: "/",
  },

  openGraph: {
    type: "website",
    locale: "en_GB",
    url: SITE_URL,
    siteName: "Al Mumin Travels UK",
    title: "Al Mumin Travels UK | Trusted Hajj & Umrah Packages",
    description:
      "Tailored UK Hajj, Umrah, Ziyarat, and Halal tour packages with flights, visas, Haram-side hotels, and dedicated UK support.",
    images: [
      {
        url: OG_IMAGE,
        width: 1200,
        height: 630,
        alt: "Pilgrims gathered at the Holy Kaaba in Makkah – Al Mumin Travels UK",
      },
    ],
  },

  twitter: {
    card: "summary_large_image",
    title: "Al Mumin Travels UK | Trusted Hajj & Umrah Packages",
    description:
      "Book UK Hajj, Umrah, Ziyarat, and Halal tour packages with flights, visas, hotels, and 24/7 pilgrim support.",
    images: [OG_IMAGE],
  },

  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },

  icons: {
    icon: [
      {
        url: "/logo.jpeg",
        sizes: "any",
      },
      {
        url: "/logo.jpeg",
        type: "image/jpeg",
        sizes: "32x32",
      },
    ],
    apple: [
      {
        url: "/logo.jpeg",
        sizes: "180x180",
        type: "image/jpeg",
      },
    ],
  },

  verification: {
    google: "hp7XUC-2EDg3Z2WIW-UU-4GGN0C_V-iskpcRVOT_70Q",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0f2f24",
};

const travelAgencyJsonLd = {
  "@context": "https://schema.org",
  "@type": "TravelAgency",
  name: "Al Mumin Travels UK",
  url: SITE_URL,
  logo: `${SITE_URL}/logo.jpeg`,
  image: `${SITE_URL}${OG_IMAGE}`,
  description:
    "UK-based Islamic travel agency offering Hajj, Umrah, Ziyarat, and Halal combo tour packages with flights, Saudi visa assistance, and Haram-side hotels.",
  telephone: "+442033556230",
  email: "Info@almumintravels.co.uk",
  priceRange: "££-£££",
  address: {
    "@type": "PostalAddress",
    streetAddress: "9a, 1st Floor, Waterborne Walk",
    addressLocality: "Leighton Buzzard",
    postalCode: "LU7 1DH",
    addressCountry: "GB",
  },
  areaServed: {
    "@type": "Country",
    name: "United Kingdom",
  },
  openingHoursSpecification: [
    {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
      opens: "09:00",
      closes: "18:00",
    },
    {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: ["Saturday", "Sunday"],
      opens: "10:00",
      closes: "16:00",
    },
  ],
  sameAs: [
    "https://www.instagram.com/almumintravelsuk",
    "https://www.facebook.com/share/1KJXwzAdDr/",
  ],
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { settings } = await getSiteSettingsServer();
  const dynamicJsonLd = {
    ...travelAgencyJsonLd,
    name: settings.siteName,
    logo: settings.logoUrl.startsWith("http")
      ? settings.logoUrl
      : `${SITE_URL}${settings.logoUrl}`,
    telephone: settings.phone.replace(/\s+/g, ""),
    email: settings.email,
    address: {
      ...travelAgencyJsonLd.address,
      streetAddress: settings.address,
    },
  };

  return (
    <html
      lang="en-GB"
      className={`${geist.variable} ${geistMono.variable}`}
    >
      <body className="font-sans antialiased">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(dynamicJsonLd).replace(/</g, "\\u003c"),
          }}
        />
        <SiteSettingsProvider initialSettings={settings}>
          {children}

          {/* Global UI Components */}
          <EnquiryPopup />
          <FloatingButtons />
        </SiteSettingsProvider>

        {/* Tawk.to Chat Widget (skipped on /admin) */}
        <Script
          id="tawk-to"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `
              if (!window.location.pathname.startsWith('/admin')) {
                var Tawk_API = Tawk_API || {}, Tawk_LoadStart = new Date();
                (function(){
                  var s1 = document.createElement("script"),
                      s0 = document.getElementsByTagName("script")[0];
                  s1.async = true;
                  s1.src = 'https://embed.tawk.to/69a0416342971f1c3a86026f/1jicvur7h';
                  s1.charset = 'UTF-8';
                  s1.setAttribute('crossorigin','*');
                  s0.parentNode.insertBefore(s1, s0);
                })();
              }
            `,
          }}
        />
      </body>
    </html>
  );
}