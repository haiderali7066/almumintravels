import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { DEFAULT_BLOGS } from "@/lib/blog-constants";
import { connectToDatabase, isMongoConfigured } from "@/lib/mongodb";
import { BlogModel } from "@/models/Blog";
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
    const existingCount = await BlogModel.countDocuments();
    if (existingCount > 0) {
      await SiteSettingModel.updateOne(
        { key: "default_blogs_seeded_v1" },
        { $setOnInsert: { value: "existing" } },
        { upsert: true }
      );
      return NextResponse.json({
        inserted: 0,
        message: "Blog posts already exist. Skipping default import.",
      });
    }

    const inserted = await BlogModel.insertMany(DEFAULT_BLOGS);
    await SiteSettingModel.updateOne(
      { key: "default_blogs_seeded_v1" },
      { $set: { value: "seeded" } },
      { upsert: true }
    );

    return NextResponse.json({
      inserted: inserted.length,
      message: `Loaded ${inserted.length} starter blog posts.`,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to load starter blog posts. Please try again." },
      { status: 503 }
    );
  }
}
