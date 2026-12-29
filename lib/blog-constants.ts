import { z } from "zod";
import { isSafeImageUrl } from "@/lib/package-constants";

export const BLOG_CATEGORIES = [
  "Umrah Guide",
  "Hajj Tips",
  "Ziyarat",
  "Travel Advice",
  "Halal Tours",
] as const;

export type BlogCategory = (typeof BLOG_CATEGORIES)[number];

export interface BlogDTO {
  _id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  coverImageUrl: string;
  coverImagePublicId?: string;
  category: BlogCategory;
  author: string;
  readTime: string;
  isPublished: boolean;
  featured: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export function slugifyTitle(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 120);
}

export function estimateReadTime(content: string): string {
  const words = content.trim().split(/\s+/).filter(Boolean).length;
  const mins = Math.max(1, Math.round(words / 200));
  return `${mins} min read`;
}

export const blogInputSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Title must be at least 3 characters")
    .max(160, "Title must be 160 characters or fewer"),
  slug: z
    .string()
    .trim()
    .transform((v) => slugifyTitle(v))
    .refine((v) => v.length >= 2, "URL slug must be at least 2 characters"),
  excerpt: z
    .string()
    .trim()
    .min(10, "Short summary must be at least 10 characters")
    .max(360, "Short summary must be 360 characters or fewer"),
  content: z
    .string()
    .trim()
    .min(30, "Article content must be at least 30 characters")
    .max(30000, "Article content is too long"),
  coverImageUrl: z
    .string()
    .trim()
    .min(1, "Cover photo is required")
    .max(1000, "Image URL is too long")
    .refine(isSafeImageUrl, "Cover photo must be an https:// URL or local /path"),
  coverImagePublicId: z.string().trim().max(300).optional().default(""),
  category: z.enum(BLOG_CATEGORIES),
  author: z.string().trim().min(2).max(80).optional().default("Al Mumin Travels Team"),
  readTime: z.string().trim().max(30).optional().default(""),
  isPublished: z.boolean().optional().default(true),
  featured: z.boolean().optional().default(false),
});

export type BlogInput = z.infer<typeof blogInputSchema>;

export const DEFAULT_BLOGS: Array<Omit<BlogDTO, "_id" | "createdAt" | "updatedAt">> = [
  {
    title: "First-Time Umrah Checklist for UK Pilgrims",
    slug: "first-time-umrah-checklist-uk-pilgrims",
    excerpt:
      "Everything you should prepare before flying from the UK to Makkah and Madinah — from visas and Ihram to packing smart for comfort.",
    category: "Umrah Guide",
    author: "Al Mumin Travels Team",
    readTime: "4 min read",
    coverImageUrl: "/kaaba-pilgrims-holy-mosque.jpg",
    coverImagePublicId: "",
    isPublished: true,
    featured: true,
    content: `Preparing for your first Umrah is deeply exciting. Taking care of the practical details early lets you focus fully on worship once you arrive in Makkah and Madinah.

## 1. Passport & Visa Documents
Ensure your passport has at least six months of validity remaining beyond your return date. Keep printed and digital copies of your Umrah visa, flight tickets, hotel vouchers, and travel insurance easy to reach in your hand luggage.

## 2. Packing Your Ihram & Essentials
Men should pack two sets of Ihram garments along with a comfortable waist belt and open sandals that leave the ankle bones uncovered. Women should pack modest, breathable clothing suitable for warm weather and comfortable walking shoes.

- Unscented soap, shampoo, and lip balm for the state of Ihram
- A lightweight travel prayer mat and small drawstring shoe bag
- A reusable water bottle and UK-to-Saudi power adapter
- Basic personal medication and blister plasters

## 3. Spiritual Preparation
Before you depart, review the steps of Umrah: entering Ihram before the Miqat, performing Tawaf around the Kaaba, praying two rak'ahs behind Maqam Ibrahim, completing Sa'i between Safa and Marwah, and trimming or shaving the hair.

## 4. Arriving Rested & Ready
Try to keep your first evening unhurried. Check into your hotel, stay hydrated, and head to Masjid al-Haram with a calm heart. Our UK team and on-ground guides are always available if you need help along the way.`,
  },
  {
    title: "Best Time of Year to Perform Umrah from the UK",
    slug: "best-time-to-perform-umrah-from-uk",
    excerpt:
      "Compare weather, crowd levels, school holidays, and hotel prices across the year to choose the ideal Umrah dates for your family.",
    category: "Travel Advice",
    author: "Al Mumin Travels Team",
    readTime: "3 min read",
    coverImageUrl: "/4.jpg",
    coverImagePublicId: "",
    isPublished: true,
    featured: false,
    content: `Umrah can be performed throughout the year outside the Hajj period, so the best time depends on your weather preference, budget, and whether you are travelling with children.

## Cooler Weather (November to February)
Winter is one of the most comfortable times to walk between your hotel and the Haram. Daytime temperatures in Makkah and Madinah are pleasant, making it popular for families and elderly pilgrims.

## Quieter Months (September to November)
If you prefer calmer courtyards and better value on 4-star and 5-star Haram-side hotels, early autumn offers an ideal balance of availability and relaxed atmosphere.

## UK School Holidays
December, February half-term, and Easter fill up fastest because families can travel without missing school. Booking two to three months ahead helps secure closer hotels and preferred flight times.

## Ramadan Umrah
Performing Umrah during Ramadan carries immense reward. Plan well in advance, expect lively evenings around both Holy Mosques, and keep midday hours restful to save energy for Taraweeh and Qiyam.`,
  },
  {
    title: "Historic Ziyarat Places to Visit in Makkah & Madinah",
    slug: "historic-ziyarat-places-makkah-madinah",
    excerpt:
      "A concise guide to the blessed landmarks in Makkah and Madinah that bring Islamic history to life during your pilgrimage.",
    category: "Ziyarat",
    author: "Al Mumin Travels Team",
    readTime: "4 min read",
    coverImageUrl: "/pilgrims-prayer-mosque-spiritual.jpg",
    coverImagePublicId: "",
    isPublished: true,
    featured: false,
    content: `Beyond the core rituals of Umrah and Hajj, visiting historic Ziyarat sites deepens your connection to the life of the Prophet Muhammad (peace be upon him) and the early Muslim community.

## Sacred Sites in Makkah
- Jabal al-Nour & Cave of Hira: The mountain where the first revelation of the Quran was received.
- Jabal Thawr: The cave where the Prophet and Abu Bakr (may Allah be pleased with him) took refuge during the migration.
- Mina, Arafat & Muzdalifah: Key stations of Hajj that give visitors a clear picture of the annual pilgrimage.

## Sacred Sites in Madinah
- Masjid Quba: The first mosque built in Islam, where praying two rak'ahs carries the reward of an Umrah.
- Mount Uhud & Martyrs' Cemetery: A moving reminder of sacrifice, patience, and devotion.
- Masjid al-Qiblatayn: The mosque where the direction of prayer was changed towards the Kaaba in Makkah.

## Visiting With Respect
Dress modestly, keep voices low, and stay hydrated during morning tours. Travelling with a knowledgeable guide makes it easy to reflect on the authentic history of each site.`,
  },
];
