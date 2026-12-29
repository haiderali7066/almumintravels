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

export interface CategoryFormConfig {
  shortLabel: string;
  description: string;
  titleLabel: string;
  titlePlaceholder: string;
  titleSuggestions: string[];
  hotelLabel: string;
  hotelPlaceholder: string;
  hotelHint: string;
  hotelSuggestions?: string[];
  priceLabel: string;
  pricePlaceholder: string;
  amenitiesLabel: string;
  amenitiesPlaceholder: string;
  defaultAmenities: string[];
  suggestedAmenities: string[];
  extraHelper?: {
    label: string;
    placeholder: string;
    type: "destination" | "tier";
    suggestions: string[];
  };
}

export const CATEGORY_FORM_CONFIG: Record<PackageTier, CategoryFormConfig> = {
  "5-star": {
    shortLabel: "5-Star",
    description: "Luxury Umrah package with 5-star Haram-side hotels in Makkah & Madinah.",
    titleLabel: "Duration (Nights)",
    titlePlaceholder: "e.g. 7 Nights",
    titleSuggestions: ["5 Nights", "7 Nights", "10 Nights", "14 Nights", "21 Nights"],
    hotelLabel: "5-Star Hotels",
    hotelPlaceholder: "e.g. 5 Star Hotels In Makkah & Madinah",
    hotelHint: "Include hotel names, star rating, or walking distance to Haram.",
    hotelSuggestions: [
      "5 Star Hotels In Makkah & Madinah",
      "Clock Tower Makkah & Oberoi Madinah",
    ],
    priceLabel: "Starting Price",
    pricePlaceholder: "e.g. £999",
    amenitiesLabel: "Included Services",
    amenitiesPlaceholder: "e.g. Daily Breakfast",
    defaultAmenities: [
      "Return Flight Tickets",
      "Visa Assistance",
      "All Ground Transport",
      "Ziarats & Umrah Guidance",
    ],
    suggestedAmenities: [
      "Return Flight Tickets",
      "Visa Assistance",
      "All Ground Transport",
      "Ziarats & Umrah Guidance",
      "Daily Breakfast",
      "Haram View Option",
      "VIP Private Transfer",
      "24/7 On-Ground Support",
    ],
  },
  "4-star": {
    shortLabel: "4-Star",
    description: "Balanced comfort Umrah package close to Masjid al-Haram & Masjid an-Nabawi.",
    titleLabel: "Duration (Nights)",
    titlePlaceholder: "e.g. 10 Nights",
    titleSuggestions: ["5 Nights", "7 Nights", "10 Nights", "14 Nights", "21 Nights"],
    hotelLabel: "4-Star Hotels",
    hotelPlaceholder: "e.g. 4 Star Hotels In Makkah & Madinah",
    hotelHint: "Add hotel names or approximate walk to the mosques.",
    hotelSuggestions: [
      "4 Star Hotels In Makkah & Madinah",
      "4 Star Walking Distance Hotels",
    ],
    priceLabel: "Starting Price",
    pricePlaceholder: "e.g. £850",
    amenitiesLabel: "Included Services",
    amenitiesPlaceholder: "e.g. Breakfast Included",
    defaultAmenities: [
      "Return Flight Tickets",
      "Visa Assistance",
      "All Ground Transport",
      "Ziarats & Umrah Guidance",
    ],
    suggestedAmenities: [
      "Return Flight Tickets",
      "Visa Assistance",
      "All Ground Transport",
      "Ziarats & Umrah Guidance",
      "Daily Breakfast",
      "Walking Distance to Haram",
      "Guided Group Support",
      "24/7 On-Ground Support",
    ],
  },
  "3-star": {
    shortLabel: "3-Star",
    description: "Value Umrah package ideal for families and budget-conscious pilgrims.",
    titleLabel: "Duration (Nights)",
    titlePlaceholder: "e.g. 7 Nights",
    titleSuggestions: ["5 Nights", "7 Nights", "10 Nights", "14 Nights"],
    hotelLabel: "3-Star Hotels",
    hotelPlaceholder: "e.g. 3 Star Hotels In Makkah & Madinah",
    hotelHint: "Mention shuttle access or walking time if helpful.",
    hotelSuggestions: [
      "3 Star Hotels In Makkah & Madinah",
      "3 Star Hotels with Haram Shuttle",
    ],
    priceLabel: "Starting Price",
    pricePlaceholder: "e.g. £650",
    amenitiesLabel: "Included Services",
    amenitiesPlaceholder: "e.g. Shuttle Service",
    defaultAmenities: [
      "Return Flight Tickets",
      "Visa Assistance",
      "All Ground Transport",
      "Ziarats & Umrah Guidance",
    ],
    suggestedAmenities: [
      "Return Flight Tickets",
      "Visa Assistance",
      "All Ground Transport",
      "Ziarats & Umrah Guidance",
      "Shuttle Service to Haram",
      "Group Guidance",
      "Economy Flights",
      "24/7 On-Ground Support",
    ],
  },
  hajj: {
    shortLabel: "Hajj",
    description: "Complete Hajj pilgrimage with flights, accommodation, and scholar guidance.",
    titleLabel: "Hajj Duration",
    titlePlaceholder: "e.g. 14 Nights",
    titleSuggestions: ["10 Nights", "14 Nights", "21 Nights", "28 Nights"],
    hotelLabel: "Accommodation & Tier",
    hotelPlaceholder: "e.g. 5 Star Hotels In Makkah & Madinah",
    hotelHint: "Describe hotel tier, Makkah/Madinah stay, or camp arrangements.",
    hotelSuggestions: [
      "5 Star Hotels In Makkah & Madinah",
      "4 Star Hotels In Makkah & Madinah",
      "3 Star Hotels In Makkah & Madinah",
    ],
    priceLabel: "Package Price",
    pricePlaceholder: "e.g. £2,499",
    amenitiesLabel: "Hajj Inclusions",
    amenitiesPlaceholder: "e.g. Scholar-Led Group",
    defaultAmenities: [
      "Return Flight Tickets",
      "Visa Assistance",
      "All Ground Transport",
      "Guided Ziarats",
      "Hajj Guidance & Ritual Support",
    ],
    suggestedAmenities: [
      "Return Flight Tickets",
      "Visa Assistance",
      "All Ground Transport",
      "Guided Ziarats",
      "Hajj Guidance & Ritual Support",
      "Mina & Arafat Arrangements",
      "Scholar-Led Group",
      "Full Board Meals",
      "24/7 On-Ground Support",
    ],
    extraHelper: {
      label: "Accommodation Standard",
      placeholder: "Pick a hotel tier",
      type: "tier",
      suggestions: ["5 Star", "4 Star", "3 Star", "VIP Executive"],
    },
  },
  "halal-tours": {
    shortLabel: "Halal Tours",
    description: "Multi-city Umrah combined with a halal-friendly international stopover.",
    titleLabel: "Tour Title",
    titlePlaceholder: "e.g. Umrah + Dubai",
    titleSuggestions: [
      "Umrah + Dubai",
      "Umrah + Turkey",
      "Umrah + Qatar",
      "Umrah + Egypt",
      "Umrah + Jordan",
    ],
    hotelLabel: "Destinations & Hotels",
    hotelPlaceholder: "e.g. Hotels in Makkah, Madinah & Dubai",
    hotelHint: "List all cities covered by the hotel stays.",
    hotelSuggestions: [
      "Hotels in Makkah, Madinah & Dubai",
      "Hotels in Makkah, Madinah & Turkey",
      "Hotels in Makkah, Madinah & Qatar",
      "Hotels in Makkah, Madinah & Egypt",
    ],
    priceLabel: "Combo Price",
    pricePlaceholder: "e.g. £799",
    amenitiesLabel: "Tour Inclusions",
    amenitiesPlaceholder: "e.g. Guided City Tour",
    defaultAmenities: [
      "All Flights Included",
      "Visas Included",
      "All Ground Transport",
      "Umrah Guidance",
    ],
    suggestedAmenities: [
      "All Flights Included",
      "Visas Included",
      "All Ground Transport",
      "Umrah Guidance",
      "Guided City Tour",
      "Daily Breakfast",
      "Airport Transfers",
      "Halal-Friendly Hotels",
    ],
    extraHelper: {
      label: "Add-on Destination",
      placeholder: "e.g. Istanbul, Dubai, Doha, Cairo",
      type: "destination",
      suggestions: ["Dubai", "Turkey", "Qatar", "Egypt", "Jordan", "Malaysia"],
    },
  },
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
