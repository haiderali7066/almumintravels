import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { getAdminSessionFromRequest, requireAdmin } from "@/lib/auth";
import { connectToDatabase, isMongoConfigured } from "@/lib/mongodb";
import { deleteImageFromCloudinary } from "@/lib/cloudinary";
import { packageInputSchema } from "@/lib/package-constants";
import { PackageModel } from "@/models/Package";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(request: NextRequest, context: RouteContext) {
  const { id } = await context.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid package ID." }, { status: 400 });
  }

  if (!isMongoConfigured()) {
    return NextResponse.json({ error: "Database is not configured." }, { status: 503 });
  }

  try {
    await connectToDatabase();
    const doc = await PackageModel.findById(id).lean();
    if (!doc) {
      return NextResponse.json({ error: "Package not found." }, { status: 404 });
    }

    if (!doc.isActive) {
      const { session } = getAdminSessionFromRequest(request);
      if (!session) {
        return NextResponse.json({ error: "Package not found." }, { status: 404 });
      }
    }

    return NextResponse.json({
      package: {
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
      },
    });
  } catch {
    return NextResponse.json({ error: "Unable to load package." }, { status: 503 });
  }
}

export async function PUT(request: NextRequest, context: RouteContext) {
  const { errorResponse } = requireAdmin(request);
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid package ID." }, { status: 400 });
  }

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
    const existing = await PackageModel.findById(id);
    if (!existing) {
      return NextResponse.json({ error: "Package not found." }, { status: 404 });
    }

    const oldPublicId = existing.imagePublicId ?? "";
    const newPublicId = parsed.data.imagePublicId ?? "";

    existing.tier = parsed.data.tier;
    existing.nights = parsed.data.nights;
    existing.hotel = parsed.data.hotel;
    existing.price = parsed.data.price;
    existing.amenities = parsed.data.amenities;
    existing.imageUrl = parsed.data.imageUrl;
    existing.imagePublicId = newPublicId;
    existing.isActive = parsed.data.isActive;
    existing.featured = parsed.data.featured;
    existing.sortOrder = parsed.data.sortOrder;

    await existing.save();

    if (oldPublicId && oldPublicId !== newPublicId) {
      await deleteImageFromCloudinary(oldPublicId);
    }

    return NextResponse.json({
      package: {
        _id: String(existing._id),
        tier: existing.tier,
        nights: existing.nights,
        hotel: existing.hotel,
        price: existing.price,
        amenities: existing.amenities,
        imageUrl: existing.imageUrl,
        imagePublicId: existing.imagePublicId ?? "",
        isActive: existing.isActive,
        featured: existing.featured,
        sortOrder: existing.sortOrder ?? 0,
        createdAt: existing.createdAt?.toISOString?.() ?? "",
        updatedAt: existing.updatedAt?.toISOString?.() ?? "",
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to update package right now. Please try again." },
      { status: 503 }
    );
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  const { errorResponse } = requireAdmin(request);
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid package ID." }, { status: 400 });
  }

  if (!isMongoConfigured()) {
    return NextResponse.json(
      { error: "Database is not available right now." },
      { status: 503 }
    );
  }

  try {
    await connectToDatabase();
    const deleted = await PackageModel.findByIdAndDelete(id).lean();
    if (!deleted) {
      return NextResponse.json({ error: "Package not found." }, { status: 404 });
    }

    if (deleted.imagePublicId) {
      await deleteImageFromCloudinary(deleted.imagePublicId);
    }

    return NextResponse.json({ ok: true, id });
  } catch {
    return NextResponse.json(
      { error: "Unable to delete package right now. Please try again." },
      { status: 503 }
    );
  }
}
