import { connectToDatabase, isMongoConfigured } from "@/lib/mongodb";
import {
  DEFAULT_PACKAGES,
  type PackageTier,
  type TravelPackageDTO,
} from "@/lib/package-constants";
import { PackageModel } from "@/models/Package";
import { SiteSettingModel } from "@/models/SiteSetting";

const SEED_SETTING_KEY = "default_packages_seeded_v1";

function getFallbackPackages(tier?: PackageTier): TravelPackageDTO[] {
  const source = tier
    ? DEFAULT_PACKAGES.filter((pkg) => pkg.tier === tier)
    : DEFAULT_PACKAGES;

  return source.map((pkg, idx) => ({
    ...pkg,
    _id: `fallback-${pkg.tier}-${idx}`,
  }));
}

let inFlightSeed: Promise<{ inserted: number; alreadySeeded: boolean }> | null =
  null;

/**
 * Seeds the 16 existing site packages into MongoDB once on first connection.
 * Records a SiteSetting flag so deleting packages later in /admin will never
 * cause defaults to be re-inserted automatically.
 */
export async function ensureDefaultPackagesSeeded(): Promise<{
  inserted: number;
  alreadySeeded: boolean;
}> {
  if (inFlightSeed) return inFlightSeed;

  inFlightSeed = (async () => {
    const marker = await SiteSettingModel.findOne({ key: SEED_SETTING_KEY }).lean();
    if (marker) {
      return { inserted: 0, alreadySeeded: true };
    }

    const existingCount = await PackageModel.countDocuments();
    if (existingCount > 0) {
      await SiteSettingModel.updateOne(
        { key: SEED_SETTING_KEY },
        { $setOnInsert: { value: "existing" } },
        { upsert: true }
      );
      return { inserted: 0, alreadySeeded: true };
    }

    // Atomically claim seeding lock before inserting to prevent duplicate races
    const claim = await SiteSettingModel.findOneAndUpdate(
      { key: SEED_SETTING_KEY },
      { $setOnInsert: { value: "seeded" } },
      { upsert: true, new: false }
    ).lean();

    if (claim) {
      return { inserted: 0, alreadySeeded: true };
    }

    const inserted = await PackageModel.insertMany(DEFAULT_PACKAGES);
    return { inserted: inserted.length, alreadySeeded: false };
  })().finally(() => {
    inFlightSeed = null;
  });

  return inFlightSeed;
}

export async function getActivePackagesServer(tier?: PackageTier): Promise<{
  packages: TravelPackageDTO[];
  source: "mongodb" | "fallback";
}> {
  if (!isMongoConfigured()) {
    return { packages: getFallbackPackages(tier), source: "fallback" };
  }

  try {
    await connectToDatabase();
    await ensureDefaultPackagesSeeded();

    const filter: Record<string, unknown> = { isActive: true };
    if (tier) {
      filter.tier = tier;
    }

    const docs = await PackageModel.find(filter)
      .sort({ sortOrder: 1, createdAt: -1 })
      .lean();

    const packages: TravelPackageDTO[] = docs.map((doc) => ({
      _id: String(doc._id),
      tier: doc.tier,
      nights: doc.nights,
      hotel: doc.hotel,
      price: doc.price,
      amenities: doc.amenities,
      imageUrl: doc.imageUrl,
      imagePublicId: doc.imagePublicId ?? "",
      isActive: doc.isActive,
      featured: doc.featured,
      sortOrder: doc.sortOrder ?? 0,
      createdAt: doc.createdAt?.toISOString?.() ?? "",
      updatedAt: doc.updatedAt?.toISOString?.() ?? "",
    }));

    return { packages, source: "mongodb" };
  } catch {
    return { packages: getFallbackPackages(tier), source: "fallback" };
  }
}
