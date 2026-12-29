import { NextRequest, NextResponse } from "next/server";
import { getAdminSessionFromRequest, requireAdmin } from "@/lib/auth";
import { blogInputSchema, estimateReadTime } from "@/lib/blog-constants";
import { ensureDefaultBlogsSeeded } from "@/lib/blogs-server";
import { connectToDatabase, isMongoConfigured } from "@/lib/mongodb";
import { BlogModel } from "@/models/Blog";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const includeDrafts = searchParams.get("all") === "true";

  let isAdmin = false;
  if (includeDrafts) {
    const { session } = getAdminSessionFromRequest(request);
    isAdmin = Boolean(session);
  }

  if (!isMongoConfigured()) {
    return NextResponse.json({ blogs: [], source: "unconfigured", dbConnected: false });
  }

  try {
    await connectToDatabase();
    await ensureDefaultBlogsSeeded();

    const filter: Record<string, unknown> = isAdmin ? {} : { isPublished: true };
    const docs = await BlogModel.find(filter)
      .sort({ featured: -1, createdAt: -1 })
      .lean();

    const blogs = docs.map((doc) => ({
      _id: String(doc._id),
      title: doc.title,
      slug: doc.slug,
      excerpt: doc.excerpt,
      content: doc.content,
      coverImageUrl: doc.coverImageUrl,
      coverImagePublicId: doc.coverImagePublicId ?? "",
      category: doc.category,
      author: doc.author || "Al Mumin Travels Team",
      readTime: doc.readTime || estimateReadTime(doc.content),
      isPublished: doc.isPublished,
      featured: doc.featured,
      createdAt: doc.createdAt?.toISOString?.() ?? "",
      updatedAt: doc.updatedAt?.toISOString?.() ?? "",
    }));

    return NextResponse.json({ blogs, source: "database", dbConnected: true });
  } catch {
    return NextResponse.json({ blogs: [], source: "unavailable", dbConnected: false });
  }
}

export async function POST(request: NextRequest) {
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

  const parsed = blogInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Please check the blog fields." },
      { status: 400 }
    );
  }

  try {
    await connectToDatabase();
    const existingSlug = await BlogModel.findOne({ slug: parsed.data.slug }).lean();
    if (existingSlug) {
      return NextResponse.json(
        { error: "Another post already uses this URL link. Please choose a different slug." },
        { status: 409 }
      );
    }

    const created = await BlogModel.create({
      ...parsed.data,
      readTime: parsed.data.readTime || estimateReadTime(parsed.data.content),
    });

    return NextResponse.json(
      {
        blog: {
          _id: String(created._id),
          title: created.title,
          slug: created.slug,
          excerpt: created.excerpt,
          content: created.content,
          coverImageUrl: created.coverImageUrl,
          coverImagePublicId: created.coverImagePublicId ?? "",
          category: created.category,
          author: created.author,
          readTime: created.readTime,
          isPublished: created.isPublished,
          featured: created.featured,
          createdAt: created.createdAt?.toISOString?.() ?? "",
          updatedAt: created.updatedAt?.toISOString?.() ?? "",
        },
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to save blog post right now. Please try again." },
      { status: 503 }
    );
  }
}
