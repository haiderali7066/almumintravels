import { NextRequest, NextResponse } from "next/server";
import { getAdminSessionFromRequest, requireAdmin } from "@/lib/auth";
import { connectToDatabase, isMongoConfigured } from "@/lib/mongodb";
import {
  PACKAGE_TIERS,
  packageInputSchema,
  type PackageTier,
} from "@/lib/package-constants";
import { ensureDefaultPackagesSeeded } from "@/lib/packages-server";
import { PackageModel } from "@/models/Package";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const tierParam = searchParams.get("tier")?.trim() ?? "";
  const includeInactive = searchParams.get("all") === "true";

  if (tierParam && !PACKAGE_TIERS.includes(tierParam as PackageTier)) {
    return NextResponse.json({ error: "Invalid package tier." }, { status: 400 });
  }

  // Only authenticated admins can view inactive/draft packages
  let isAdmin = false;
  if (includeInactive) {
    const { session } = getAdminSessionFromRequest(request);
    isAdmin = Boolean(session);
  }

  if (!isMongoConfigured()) {
    return NextResponse.json({
      packages: [],
      source: "unconfigured",
      dbConnected: false,
    });
  }

  try {
    await connectToDatabase();
    await ensureDefaultPackagesSeeded();

    const filter: Record<string, unknown> = {};
    if (tierParam) {
      filter.tier = tierParam;
    }
    if (!isAdmin) {
      filter.isActive = true;
    }

    const docs = await PackageModel.find(filter)
      .sort({ sortOrder: 1, createdAt: -1 })
      .lean();

    const packages = docs.map((doc) => ({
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

    return NextResponse.json({
      packages,
      source: "mongodb",
      dbConnected: true,
    });
  } catch {
    return NextResponse.json({
      packages: [],
      source: "unavailable",
      dbConnected: false,
    });
  }
}

export async function POST(request: NextRequest) {
  const { errorResponse } = requireAdmin(request);
  if (errorResponse) return errorResponse;

  if (!isMongoConfigured()) {
    return NextResponse.json(
      { error: "MONGODB_URI is not configured. Add it to your environment variables." },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = packageInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid package fields." },
      { status: 400 }
    );
  }

  try {
    await connectToDatabase();
    const created = await PackageModel.create(parsed.data);

    return NextResponse.json(
      {
        package: {
          _id: String(created._id),
          tier: created.tier,
          nights: created.nights,
          hotel: created.hotel,
          price: created.price,
          amenities: created.amenities,
          imageUrl: created.imageUrl,
          imagePublicId: created.imagePublicId ?? "",
          isActive: created.isActive,
          featured: created.featured,
          sortOrder: created.sortOrder ?? 0,
          createdAt: created.createdAt?.toISOString?.() ?? "",
          updatedAt: created.updatedAt?.toISOString?.() ?? "",
        },
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to save package to MongoDB. Check your database connection." },
      { status: 503 }
    );
  }
}
