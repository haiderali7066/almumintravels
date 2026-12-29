import { z } from "zod";
import { isSafeImageUrl } from "@/lib/package-constants";

export interface SiteSettingsDTO {
  siteName: string;
  logoUrl: string;
  logoPublicId: string;
  phone: string;
  whatsappNumber: string;
  email: string;
  address: string;
}

export const SITE_SETTINGS_KEY = "site_profile_v1";

export const DEFAULT_SITE_SETTINGS: SiteSettingsDTO = {
  siteName: "Al Mumin Travels",
  logoUrl: "/logo.jpeg",
  logoPublicId: "",
  phone: "+44 2033 556230",
  whatsappNumber: "442033556230",
  email: "Info@almumintravels.co.uk",
  address: "9a, 1st Floor, Waterborne Walk, Leighton Buzzard, LU7 1DH",
};

export const siteSettingsSchema = z.object({
  siteName: z
    .string()
    .trim()
    .min(2, "Website name must be at least 2 characters")
    .max(80, "Website name must be 80 characters or fewer"),
  logoUrl: z
    .string()
    .trim()
    .min(1, "Logo image is required")
    .max(1000, "Logo URL is too long")
    .refine(isSafeImageUrl, "Logo must be a valid https:// link or local /path"),
  logoPublicId: z.string().trim().max(300).optional().default(""),
  phone: z
    .string()
    .trim()
    .min(5, "Phone number is required")
    .max(40, "Phone number is too long"),
  whatsappNumber: z
    .string()
    .trim()
    .transform((v) => v.replace(/[^\d]/g, ""))
    .refine(
      (v) => v.length >= 7 && v.length <= 16,
      "WhatsApp number must contain 7 to 16 digits (include country code)"
    ),
  email: z.string().trim().email("Enter a valid email address").max(160),
  address: z
    .string()
    .trim()
    .min(5, "Office address is required")
    .max(240, "Office address is too long"),
});

export function toTelHref(phone: string): string {
  const cleaned = phone.replace(/[^\d+]/g, "");
  return `tel:${cleaned || "+442033556230"}`;
}
