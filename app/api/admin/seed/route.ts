import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { connectToDatabase, isMongoConfigured } from "@/lib/mongodb";
import { DEFAULT_PACKAGES } from "@/lib/package-constants";
import { PackageModel } from "@/models/Package";
import { SiteSettingModel } from "@/models/SiteSetting";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const { errorResponse } = requireAdmin(request);
  if (errorResponse) return errorResponse;

  if (!isMongoConfigured()) {
    return NextResponse.json(
      { error: "Database is not available right now." },
      { status: 503 }
    );
  }

  try {
    await connectToDatabase();
    const existingCount = await PackageModel.countDocuments();
    if (existingCount > 0) {
      await SiteSettingModel.updateOne(
        { key: "default_packages_seeded_v1" },
        { $setOnInsert: { value: "existing" } },
        { upsert: true }
      );
      return NextResponse.json({
        inserted: 0,
        message: "Database already contains packages. Skipping default import.",
      });
    }

    const inserted = await PackageModel.insertMany(DEFAULT_PACKAGES);
    await SiteSettingModel.updateOne(
      { key: "default_packages_seeded_v1" },
      { $set: { value: "seeded" } },
      { upsert: true }
    );
    return NextResponse.json({
      inserted: inserted.length,
      message: `Imported ${inserted.length} default packages into the database.`,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to import default packages. Please try again." },
      { status: 503 }
    );
  }
}
