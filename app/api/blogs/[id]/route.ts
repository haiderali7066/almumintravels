import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { getAdminSessionFromRequest, requireAdmin } from "@/lib/auth";
import { blogInputSchema, estimateReadTime } from "@/lib/blog-constants";
import { deleteImageFromCloudinary } from "@/lib/cloudinary";
import { connectToDatabase, isMongoConfigured } from "@/lib/mongodb";
import { BlogModel } from "@/models/Blog";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(request: NextRequest, context: RouteContext) {
  const { id } = await context.params;
  if (!isMongoConfigured()) {
    return NextResponse.json({ error: "Database is not available right now." }, { status: 503 });
  }

  try {
    await connectToDatabase();
    const doc = mongoose.Types.ObjectId.isValid(id)
      ? await BlogModel.findById(id).lean()
      : await BlogModel.findOne({ slug: id.toLowerCase() }).lean();

    if (!doc) {
      return NextResponse.json({ error: "Blog post not found." }, { status: 404 });
    }

    if (!doc.isPublished) {
      const { session } = getAdminSessionFromRequest(request);
      if (!session) {
        return NextResponse.json({ error: "Blog post not found." }, { status: 404 });
      }
    }

    return NextResponse.json({
      blog: {
        _id: String(doc._id),
        title: doc.title,
        slug: doc.slug,
        excerpt: doc.excerpt,
        content: doc.content,
        coverImageUrl: doc.coverImageUrl,
        coverImagePublicId: doc.coverImagePublicId ?? "",
        category: doc.category,
        author: doc.author,
        readTime: doc.readTime,
        isPublished: doc.isPublished,
        featured: doc.featured,
        createdAt: doc.createdAt?.toISOString?.() ?? "",
        updatedAt: doc.updatedAt?.toISOString?.() ?? "",
      },
    });
  } catch {
    return NextResponse.json({ error: "Unable to load blog post." }, { status: 503 });
  }
}

export async function PUT(request: NextRequest, context: RouteContext) {
  const { errorResponse } = requireAdmin(request);
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid post ID." }, { status: 400 });
  }

  if (!isMongoConfigured()) {
    return NextResponse.json({ error: "Database is not available right now." }, { status: 503 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request data." }, { status: 400 });
  }

  const parsed = blogInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Please check the blog fields." },
      { status: 400 }
    );
  }

  try {
    await connectToDatabase();
    const existing = await BlogModel.findById(id);
    if (!existing) {
      return NextResponse.json({ error: "Blog post not found." }, { status: 404 });
    }

    const duplicate = await BlogModel.findOne({
      slug: parsed.data.slug,
      _id: { $ne: existing._id },
    }).lean();
    if (duplicate) {
      return NextResponse.json(
        { error: "Another post already uses this URL link. Please choose a different slug." },
        { status: 409 }
      );
    }

    const oldPublicId = existing.coverImagePublicId ?? "";
    const newPublicId = parsed.data.coverImagePublicId ?? "";

    existing.title = parsed.data.title;
    existing.slug = parsed.data.slug;
    existing.excerpt = parsed.data.excerpt;
    existing.content = parsed.data.content;
    existing.coverImageUrl = parsed.data.coverImageUrl;
    existing.coverImagePublicId = newPublicId;
    existing.category = parsed.data.category;
    existing.author = parsed.data.author;
    existing.readTime = parsed.data.readTime || estimateReadTime(parsed.data.content);
    existing.isPublished = parsed.data.isPublished;
    existing.featured = parsed.data.featured;

    await existing.save();

    if (oldPublicId && oldPublicId !== newPublicId) {
      await deleteImageFromCloudinary(oldPublicId);
    }

    return NextResponse.json({
      blog: {
        _id: String(existing._id),
        title: existing.title,
        slug: existing.slug,
        excerpt: existing.excerpt,
        content: existing.content,
        coverImageUrl: existing.coverImageUrl,
        coverImagePublicId: existing.coverImagePublicId ?? "",
        category: existing.category,
        author: existing.author,
        readTime: existing.readTime,
        isPublished: existing.isPublished,
        featured: existing.featured,
        createdAt: existing.createdAt?.toISOString?.() ?? "",
        updatedAt: existing.updatedAt?.toISOString?.() ?? "",
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to update blog post right now. Please try again." },
      { status: 503 }
    );
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  const { errorResponse } = requireAdmin(request);
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid post ID." }, { status: 400 });
  }

  if (!isMongoConfigured()) {
    return NextResponse.json({ error: "Database is not available right now." }, { status: 503 });
  }

  try {
    await connectToDatabase();
    const deleted = await BlogModel.findByIdAndDelete(id).lean();
    if (!deleted) {
      return NextResponse.json({ error: "Blog post not found." }, { status: 404 });
    }

    if (deleted.coverImagePublicId) {
      await deleteImageFromCloudinary(deleted.coverImagePublicId);
    }

    return NextResponse.json({ ok: true, id });
  } catch {
    return NextResponse.json(
      { error: "Unable to delete blog post right now. Please try again." },
      { status: 503 }
    );
  }
}
