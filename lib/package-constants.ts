import { z } from "zod";

export const PACKAGE_TIERS = [
  "5-star",
  "4-star",
  "3-star",
  "hajj",
  "halal-tours",
] as const;

export type PackageTier = (typeof PACKAGE_TIERS)[number];

export interface TravelPackageDTO {
  _id: string;
  tier: PackageTier;
  nights: string;
  hotel: string;
  price: string;
  amenities: string[];
  imageUrl: string;
  imagePublicId?: string;
  isActive: boolean;
  featured: boolean;
  sortOrder: number;
  createdAt?: string;
  updatedAt?: string;
}

export const TIER_LABELS: Record<PackageTier, string> = {
  "5-star": "5-Star Umrah",
  "4-star": "4-Star Umrah",
  "3-star": "3-Star Umrah",
  hajj: "Hajj Packages",
  "halal-tours": "Halal Tours",
};

export const CATEGORY_DEFAULT_IMAGES: Record<PackageTier, string> = {
  "5-star": "/4.jpg",
  "4-star": "/7.jpg",
  "3-star": "/1.jpg",
  hajj: "/2.jpg",
  "halal-tours": "/3.jpg",
};

export const AMENITY_PRESETS = [
  "Return Flight Tickets",
  "Visa Assistance",
  "All Ground Transport",
  "Ziarats & Umrah Guidance",
  "Guided Ziarats",
  "Hajj Guidance & Ritual Support",
  "Daily Breakfast",
  "24/7 On-Ground Support",
];

export function isSafeImageUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  // Allow clean root-relative local asset paths like "/4.jpg" (disallow protocol-relative "//")
  if (trimmed.startsWith("/") && !trimmed.startsWith("//") && !trimmed.includes("..")) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export const packageInputSchema = z.object({
  tier: z.enum(PACKAGE_TIERS),
  nights: z
    .string()
    .trim()
    .min(1, "Duration / title is required")
    .max(80, "Must be 80 characters or fewer"),
  hotel: z
    .string()
    .trim()
    .min(2, "Hotel description is required")
    .max(160, "Must be 160 characters or fewer"),
  price: z
    .string()
    .trim()
    .min(1, "Price is required")
    .max(40, "Must be 40 characters or fewer"),
  amenities: z
    .array(z.string().trim().min(1).max(120))
    .min(1, "Add at least one amenity")
    .max(20, "Maximum 20 amenities"),
  imageUrl: z
    .string()
    .trim()
    .min(1, "Package image is required")
    .max(1000, "Image URL is too long")
    .refine(isSafeImageUrl, "Image URL must be an https/http URL or local /path"),
  imagePublicId: z.string().trim().max(300).optional().default(""),
  isActive: z.boolean().optional().default(true),
  featured: z.boolean().optional().default(false),
  sortOrder: z.number().int().min(0).max(9999).optional().default(0),
});

export type PackageInput = z.infer<typeof packageInputSchema>;

export const DEFAULT_PACKAGES: Array<Omit<TravelPackageDTO, "_id" | "createdAt" | "updatedAt">> = [
  // 5-Star Umrah
  {
    tier: "5-star",
    nights: "7 Nights",
    hotel: "5 Star Hotels In Makkah & Madinah",
    amenities: ["Flights", "Visa", "Transport", "Ziarats & Umrah Guidance"],
    price: "£899",
    imageUrl: "/4.jpg",
    imagePublicId: "",
    isActive: true,
    featured: true,
    sortOrder: 1,
  },
  {
    tier: "5-star",
    nights: "10 Nights",
    hotel: "5 Star Hotels In Makkah & Madinah",
    amenities: [
      "Return Flight Tickets",
      "Visa Assistance",
      "All Ground Transport",
      "Ziarats & Umrah Guidance",
    ],
    price: "£999",
    imageUrl: "/4.jpg",
    imagePublicId: "",
    isActive: true,
    featured: false,
    sortOrder: 2,
  },
  {
    tier: "5-star",
    nights: "14 Nights",
    hotel: "5 Star Hotels In Makkah & Madinah",
    amenities: [
      "Return Flight Tickets",
      "Visa Assistance",
      "All Ground Transport",
      "Ziarats & Umrah Guidance",
    ],
    price: "£1,150",
    imageUrl: "/4.jpg",
    imagePublicId: "",
    isActive: true,
    featured: false,
    sortOrder: 3,
  },
  // 4-Star Umrah
  {
    tier: "4-star",
    nights: "7 Nights",
    hotel: "4 Star Hotels In Makkah & Madinah",
    amenities: ["Flights", "Visa", "Transport", "Ziarats & Umrah Guidance"],
    price: "£750",
    imageUrl: "/7.jpg",
    imagePublicId: "",
    isActive: true,
    featured: false,
    sortOrder: 1,
  },
  {
    tier: "4-star",
    nights: "10 Nights",
    hotel: "4 Star Hotels In Makkah & Madinah",
    amenities: [
      "Return Flight Tickets",
      "Visa Assistance",
      "All Ground Transport",
      "Ziarats & Umrah Guidance",
    ],
    price: "£850",
    imageUrl: "/7.jpg",
    imagePublicId: "",
    isActive: true,
    featured: false,
    sortOrder: 2,
  },
  {
    tier: "4-star",
    nights: "14 Nights",
    hotel: "4 Star Hotels In Makkah & Madinah",
    amenities: [
      "Return Flight Tickets",
      "Visa Assistance",
      "All Ground Transport",
      "Ziarats & Umrah Guidance",
    ],
    price: "£990",
    imageUrl: "/7.jpg",
    imagePublicId: "",
    isActive: true,
    featured: false,
    sortOrder: 3,
  },
  // 3-Star Umrah
  {
    tier: "3-star",
    nights: "7 Nights",
    hotel: "3 Star Hotels In Makkah & Madinah",
    amenities: ["Flights", "Visa", "Transport", "Ziarats & Umrah Guidance"],
    price: "£650",
    imageUrl: "/1.jpg",
    imagePublicId: "",
    isActive: true,
    featured: false,
    sortOrder: 1,
  },
  {
    tier: "3-star",
    nights: "10 Nights",
    hotel: "3 Star Hotels In Makkah & Madinah",
    amenities: [
      "Return Flight Tickets",
      "Visa Assistance",
      "All Ground Transport",
      "Ziarats & Umrah Guidance",
    ],
    price: "£750",
    imageUrl: "/1.jpg",
    imagePublicId: "",
    isActive: true,
    featured: false,
    sortOrder: 2,
  },
  {
    tier: "3-star",
    nights: "14 Nights",
    hotel: "3 Star Hotels In Makkah & Madinah",
    amenities: [
      "Return Flight Tickets",
      "Visa Assistance",
      "All Ground Transport",
      "Ziarats & Umrah Guidance",
    ],
    price: "£899",
    imageUrl: "/1.jpg",
    imagePublicId: "",
    isActive: true,
    featured: false,
    sortOrder: 3,
  },
  // Hajj
  {
    tier: "hajj",
    nights: "14 Nights",
    hotel: "5 Star Hotels In Makkah & Madinah",
    amenities: [
      "Flights",
      "Visa Assistance",
      "All Ground Transport",
      "Guided Ziarats",
      "Hajj Guidance & Ritual Support",
    ],
    price: "£2,499",
    imageUrl: "/2.jpg",
    imagePublicId: "",
    isActive: true,
    featured: true,
    sortOrder: 1,
  },
  {
    tier: "hajj",
    nights: "21 Nights",
    hotel: "4 Star Hotels In Makkah & Madinah",
    amenities: [
      "Return Flight Tickets",
      "Visa Assistance",
      "All Ground Transport",
      "Guided Ziarats",
      "Hajj Guidance & Ritual Support",
    ],
    price: "£2,999",
    imageUrl: "/2.jpg",
    imagePublicId: "",
    isActive: true,
    featured: false,
    sortOrder: 2,
  },
  {
    tier: "hajj",
    nights: "28 Nights",
    hotel: "3 Star Hotels In Makkah & Madinah",
    amenities: [
      "Return Flight Tickets",
      "Visa Assistance",
      "All Ground Transport",
      "Guided Ziarats",
      "Hajj Guidance & Ritual Support",
    ],
    price: "£3,499",
    imageUrl: "/2.jpg",
    imagePublicId: "",
    isActive: true,
    featured: false,
    sortOrder: 3,
  },
  // Halal Tours
  {
    tier: "halal-tours",
    nights: "Umrah + Dubai",
    hotel: "Hotels in Makkah, Madinah & Dubai",
    amenities: [
      "All Flights Included",
      "Visas Included",
      "All Ground Transport",
      "Umrah Guidance",
    ],
    price: "£799",
    imageUrl: "/3.jpg",
    imagePublicId: "",
    isActive: true,
    featured: true,
    sortOrder: 1,
  },
  {
    tier: "halal-tours",
    nights: "Umrah + Qatar",
    hotel: "Hotels in Makkah, Madinah & Qatar",
    amenities: [
      "All Flights Included",
      "Visas Included",
      "All Ground Transport",
      "Umrah Guidance",
    ],
    price: "£799",
    imageUrl: "/5.jpg",
    imagePublicId: "",
    isActive: true,
    featured: false,
    sortOrder: 2,
  },
  {
    tier: "halal-tours",
    nights: "Umrah + Turkey",
    hotel: "Hotels in Makkah, Madinah & Turkey",
    amenities: [
      "All Flights Included",
      "Visas Included",
      "All Ground Transport",
      "Umrah Guidance",
    ],
    price: "£799",
    imageUrl: "/6.jpg",
    imagePublicId: "",
    isActive: true,
    featured: false,
    sortOrder: 3,
  },
  {
    tier: "halal-tours",
    nights: "Umrah + Egypt",
    hotel: "Hotels in Makkah, Madinah & Egypt",
    amenities: [
      "All Flights Included",
      "Visas Included",
      "All Ground Transport",
      "Umrah Guidance",
    ],
    price: "£799",
    imageUrl: "/7.jpg",
    imagePublicId: "",
    isActive: true,
    featured: false,
    sortOrder: 4,
  },
];
