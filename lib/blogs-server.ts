import { connectToDatabase, isMongoConfigured } from "@/lib/mongodb";
import { DEFAULT_BLOGS, type BlogDTO } from "@/lib/blog-constants";
import { BlogModel } from "@/models/Blog";
import { SiteSettingModel } from "@/models/SiteSetting";

const BLOG_SEED_KEY = "default_blogs_seeded_v1";

function getFallbackBlogs(): BlogDTO[] {
  const now = new Date("2026-12-29T09:00:00.000Z").toISOString();
  return DEFAULT_BLOGS.map((blog, idx) => ({
    ...blog,
    _id: `fallback-blog-${idx}`,
    createdAt: now,
    updatedAt: now,
  }));
}

let inFlightBlogSeed: Promise<{ inserted: number; alreadySeeded: boolean }> | null =
  null;

export async function ensureDefaultBlogsSeeded(): Promise<{
  inserted: number;
  alreadySeeded: boolean;
}> {
  if (inFlightBlogSeed) return inFlightBlogSeed;

  inFlightBlogSeed = (async () => {
    const marker = await SiteSettingModel.findOne({ key: BLOG_SEED_KEY }).lean();
    if (marker) {
      return { inserted: 0, alreadySeeded: true };
    }

    const existingCount = await BlogModel.countDocuments();
    if (existingCount > 0) {
      await SiteSettingModel.updateOne(
        { key: BLOG_SEED_KEY },
        { $setOnInsert: { value: "existing" } },
        { upsert: true }
      );
      return { inserted: 0, alreadySeeded: true };
    }

    const claim = await SiteSettingModel.findOneAndUpdate(
      { key: BLOG_SEED_KEY },
      { $setOnInsert: { value: "seeded" } },
      { upsert: true, new: false }
    ).lean();

    if (claim) {
      return { inserted: 0, alreadySeeded: true };
    }

    const inserted = await BlogModel.insertMany(DEFAULT_BLOGS);
    return { inserted: inserted.length, alreadySeeded: false };
  })().finally(() => {
    inFlightBlogSeed = null;
  });

  return inFlightBlogSeed;
}

export async function getPublishedBlogsServer(): Promise<{
  blogs: BlogDTO[];
  source: "database" | "fallback";
}> {
  if (!isMongoConfigured()) {
    return { blogs: getFallbackBlogs(), source: "fallback" };
  }

  try {
    await connectToDatabase();
    await ensureDefaultBlogsSeeded();

    const docs = await BlogModel.find({ isPublished: true })
      .sort({ featured: -1, createdAt: -1 })
      .lean();

    const blogs: BlogDTO[] = docs.map((doc) => ({
      _id: String(doc._id),
      title: doc.title,
      slug: doc.slug,
      excerpt: doc.excerpt,
      content: doc.content,
      coverImageUrl: doc.coverImageUrl,
      coverImagePublicId: doc.coverImagePublicId ?? "",
      category: doc.category,
      author: doc.author || "Al Mumin Travels Team",
      readTime: doc.readTime || "3 min read",
      isPublished: doc.isPublished,
      featured: doc.featured,
      createdAt: doc.createdAt?.toISOString?.() ?? "",
      updatedAt: doc.updatedAt?.toISOString?.() ?? "",
    }));

    return { blogs, source: "database" };
  } catch {
    return { blogs: getFallbackBlogs(), source: "fallback" };
  }
}

export async function getPublishedBlogBySlugServer(
  slug: string
): Promise<BlogDTO | null> {
  const { blogs } = await getPublishedBlogsServer();
  return blogs.find((b) => b.slug === slug) ?? null;
}
