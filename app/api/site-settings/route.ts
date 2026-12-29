import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { deleteImageFromCloudinary } from "@/lib/cloudinary";
import { connectToDatabase, isMongoConfigured } from "@/lib/mongodb";
import {
  DEFAULT_SITE_SETTINGS,
  SITE_SETTINGS_KEY,
  siteSettingsSchema,
  type SiteSettingsDTO,
} from "@/lib/site-settings";
import { SiteSettingModel } from "@/models/SiteSetting";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!isMongoConfigured()) {
    return NextResponse.json({ settings: DEFAULT_SITE_SETTINGS, source: "default" });
  }

  try {
    await connectToDatabase();
    const record = await SiteSettingModel.findOne({ key: SITE_SETTINGS_KEY }).lean();
    if (!record?.value) {
      return NextResponse.json({ settings: DEFAULT_SITE_SETTINGS, source: "database" });
    }

    const parsedJson = JSON.parse(record.value) as Partial<SiteSettingsDTO>;
    const validated = siteSettingsSchema.safeParse({
      ...DEFAULT_SITE_SETTINGS,
      ...parsedJson,
    });

    return NextResponse.json({
      settings: validated.success ? validated.data : DEFAULT_SITE_SETTINGS,
      source: "database",
    });
  } catch {
    return NextResponse.json({ settings: DEFAULT_SITE_SETTINGS, source: "default" });
  }
}

export async function PUT(request: NextRequest) {
  const { errorResponse } = requireAdmin(request);
  if (errorResponse) return errorResponse;

  if (!isMongoConfigured()) {
    return NextResponse.json(
      { error: "Database is not available right now." },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request data." }, { status: 400 });
  }

  const parsed = siteSettingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Please check the fields and try again." },
      { status: 400 }
    );
  }

  try {
    await connectToDatabase();

    let oldLogoPublicId = "";
    const existing = await SiteSettingModel.findOne({ key: SITE_SETTINGS_KEY }).lean();
    if (existing?.value) {
      try {
        const prev = JSON.parse(existing.value) as Partial<SiteSettingsDTO>;
        oldLogoPublicId = prev.logoPublicId ?? "";
      } catch {
        oldLogoPublicId = "";
      }
    }

    await SiteSettingModel.updateOne(
      { key: SITE_SETTINGS_KEY },
      { $set: { value: JSON.stringify(parsed.data) } },
      { upsert: true }
    );

    if (oldLogoPublicId && oldLogoPublicId !== parsed.data.logoPublicId) {
      await deleteImageFromCloudinary(oldLogoPublicId);
    }

    return NextResponse.json({ settings: parsed.data });
  } catch {
    return NextResponse.json(
      { error: "Unable to save site settings right now. Please try again." },
      { status: 503 }
    );
  }
}
