import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { BlogContentRenderer } from "@/components/blog-content-renderer";
import { Button } from "@/components/ui/button";
import { getPublishedBlogBySlugServer, getPublishedBlogsServer } from "@/lib/blogs-server";
import { isSafeImageUrl } from "@/lib/package-constants";
import { getSiteSettingsServer } from "@/lib/site-settings-server";
import { ArrowLeft, ArrowRight, Calendar, Clock, User } from "lucide-react";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ slug: string }>;
};

const SITE_URL =
  process.env.APP_URL?.replace(/\/$/, "") ||
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ||
  "https://almumintravels.co.uk";

function formatDate(iso?: string): string {
  if (!iso) return "";
  try {
    return new Date(iso).toLocaleDateString("en-GB", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  } catch {
    return "";
  }
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const blog = await getPublishedBlogBySlugServer(slug);

  if (!blog) {
    return {
      title: "Article Not Found",
    };
  }

  const image = isSafeImageUrl(blog.coverImageUrl)
    ? blog.coverImageUrl
    : "/kaaba-pilgrims-holy-mosque.jpg";

  return {
    title: blog.title,
    description: blog.excerpt,
    alternates: {
      canonical: `/blogs/${blog.slug}`,
    },
    openGraph: {
      type: "article",
      title: blog.title,
      description: blog.excerpt,
      url: `/blogs/${blog.slug}`,
      images: [image],
    },
    twitter: {
      card: "summary_large_image",
      title: blog.title,
      description: blog.excerpt,
      images: [image],
    },
  };
}

export default async function BlogDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const [{ blogs }, { settings }] = await Promise.all([
    getPublishedBlogsServer(),
    getSiteSettingsServer(),
  ]);

  const blog = blogs.find((b) => b.slug === slug);
  if (!blog) {
    notFound();
  }

  const related = blogs.filter((b) => b._id !== blog._id).slice(0, 2);
  const coverImage = isSafeImageUrl(blog.coverImageUrl)
    ? blog.coverImageUrl
    : "/kaaba-pilgrims-holy-mosque.jpg";

  const articleJsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: blog.title,
    description: blog.excerpt,
    image: coverImage.startsWith("http") ? coverImage : `${SITE_URL}${coverImage}`,
    author: {
      "@type": "Organization",
      name: blog.author || settings.siteName,
    },
    publisher: {
      "@type": "Organization",
      name: settings.siteName,
    },
    datePublished: blog.createdAt || undefined,
    dateModified: blog.updatedAt || blog.createdAt || undefined,
    mainEntityOfPage: `${SITE_URL}/blogs/${blog.slug}`,
  };

  return (
    <main className="w-full min-h-screen bg-[#f6f9f7] flex flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(articleJsonLd).replace(/</g, "\\u003c"),
        }}
      />

      <Header />

      {/* Article Header */}
      <section className="bg-[#0f2f24] text-white py-10 sm:py-14 px-4">
        <div className="max-w-4xl mx-auto space-y-5">
          <Link
            href="/blogs"
            className="inline-flex items-center gap-1.5 text-sm text-white/80 hover:text-[#c9a24d] transition"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Blog
          </Link>

          <span className="inline-block text-xs font-semibold bg-[#c9a24d] text-[#0f2f24] px-3 py-1 rounded-md ml-3">
            {blog.category}
          </span>

          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold leading-tight text-balance">
            {blog.title}
          </h1>

          <p className="text-base sm:text-lg text-white/80 leading-relaxed max-w-3xl">
            {blog.excerpt}
          </p>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs sm:text-sm text-white/75 pt-1">
            <span className="inline-flex items-center gap-1.5">
              <User className="w-4 h-4 text-[#c9a24d]" />
              {blog.author}
            </span>
            {blog.createdAt && (
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-[#c9a24d]" />
                {formatDate(blog.createdAt)}
              </span>
            )}
            <span className="inline-flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-[#c9a24d]" />
              {blog.readTime}
            </span>
          </div>
        </div>
      </section>

      {/* Cover Image + Body */}
      <article className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 -mt-6 sm:-mt-8 pb-14 space-y-8">
        <div className="rounded-2xl overflow-hidden shadow-xl border border-white bg-[#0f2f24]/10 aspect-[16/9]">
          <img
            src={coverImage}
            alt={blog.title}
            className="w-full h-full object-cover"
          />
        </div>

        <div className="bg-white rounded-2xl border border-[#0f2f24]/10 p-6 sm:p-10 shadow-sm">
          <BlogContentRenderer content={blog.content} />
        </div>

        {/* CTA Banner */}
        <div className="rounded-2xl bg-[#0f2f24] text-white p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="space-y-1">
            <h2 className="text-xl sm:text-2xl font-bold">
              Planning Your Upcoming Journey?
            </h2>
            <p className="text-sm text-white/80">
              Speak with our UK specialists for tailored Umrah, Hajj, and Halal tour packages.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2.5 shrink-0">
            <Link href="/umrah-packages">
              <Button className="bg-[#c9a24d] hover:bg-[#b8923f] text-[#0f2f24] font-semibold w-full sm:w-auto">
                View Packages
              </Button>
            </Link>
            <Link href="/contact">
              <Button
                variant="outline"
                className="border-white/30 bg-transparent text-white hover:bg-white/10 hover:text-white w-full sm:w-auto"
              >
                Contact Us
              </Button>
            </Link>
          </div>
        </div>

        {/* Related Articles */}
        {related.length > 0 && (
          <section className="space-y-5 pt-4">
            <h2 className="text-2xl font-bold text-[#0f2f24]">More Guides</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {related.map((item) => (
                <Link
                  key={item._id}
                  href={`/blogs/${item.slug}`}
                  className="group bg-white rounded-2xl border border-[#0f2f24]/10 overflow-hidden shadow-sm hover:shadow-lg transition flex flex-col"
                >
                  <div className="aspect-[16/10] bg-[#0f2f24]/10 overflow-hidden">
                    <img
                      src={
                        isSafeImageUrl(item.coverImageUrl)
                          ? item.coverImageUrl
                          : "/kaaba-pilgrims-holy-mosque.jpg"
                      }
                      alt={item.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  </div>
                  <div className="p-5 flex-1 flex flex-col">
                    <p className="text-xs font-semibold text-[#c9a24d] mb-1">
                      {item.category}
                    </p>
                    <h3 className="text-base font-bold text-[#0f2f24] group-hover:text-[#1b4b3a] leading-snug line-clamp-2 flex-1">
                      {item.title}
                    </h3>
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0f2f24] mt-3">
                      Read article
                      <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </article>

      <Footer />
    </main>
  );
}
