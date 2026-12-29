"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { Input } from "@/components/ui/input";
import { ArrowRight, BookOpen, Calendar, Clock, Search, Star, X } from "lucide-react";
import { BLOG_CATEGORIES, type BlogCategory, type BlogDTO } from "@/lib/blog-constants";
import { isSafeImageUrl } from "@/lib/package-constants";

function formatDate(iso?: string): string {
  if (!iso) return "";
  try {
    return new Date(iso).toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return "";
  }
}

export function BlogsView({ initialBlogs }: { initialBlogs: BlogDTO[] }) {
  const [selectedCategory, setSelectedCategory] = useState<"all" | BlogCategory>("all");
  const [searchQuery, setSearchQuery] = useState("");

  const featuredBlog = useMemo(() => {
    if (selectedCategory !== "all" || searchQuery.trim()) return null;
    return initialBlogs.find((b) => b.featured) ?? initialBlogs[0] ?? null;
  }, [initialBlogs, selectedCategory, searchQuery]);

  const filteredBlogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return initialBlogs.filter((blog) => {
      if (selectedCategory !== "all" && blog.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        blog.title.toLowerCase().includes(q) ||
        blog.excerpt.toLowerCase().includes(q) ||
        blog.category.toLowerCase().includes(q)
      );
    });
  }, [initialBlogs, selectedCategory, searchQuery]);

  const gridBlogs = useMemo(() => {
    if (!featuredBlog) return filteredBlogs;
    return filteredBlogs.filter((b) => b._id !== featuredBlog._id);
  }, [filteredBlogs, featuredBlog]);

  return (
    <main className="w-full min-h-screen bg-[#f6f9f7] flex flex-col">
      <Header />

      {/* Hero */}
      <section className="relative py-14 sm:py-20 px-4 bg-[#0f2f24] overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-[#0f2f24] via-[#133b2d] to-[#0a2119]" />
        <div className="relative max-w-4xl mx-auto text-center space-y-4">
          <p className="text-xs sm:text-sm font-semibold uppercase tracking-widest text-[#c9a24d]">
            Guides &amp; Insights
          </p>
          <h1 className="text-3xl sm:text-5xl font-bold text-white text-balance">
            Pilgrimage Blog &amp; <span className="text-[#c9a24d]">Travel Guides</span>
          </h1>
          <p className="text-base sm:text-lg text-white/80 max-w-2xl mx-auto text-balance">
            Practical Umrah checklists, Hajj advice, Ziyarat history, and travel tips to help
            you prepare with peace of mind.
          </p>
        </div>
      </section>

      <section className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-10">
        {/* Filters & Search */}
        <div className="bg-white rounded-2xl border border-[#0f2f24]/10 p-3.5 sm:p-4 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <button
              type="button"
              onClick={() => setSelectedCategory("all")}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition whitespace-nowrap shrink-0 ${
                selectedCategory === "all"
                  ? "bg-[#0f2f24] text-white"
                  : "text-[#0f2f24]/75 hover:bg-[#0f2f24]/5"
              }`}
            >
              All Articles ({initialBlogs.length})
            </button>
            {BLOG_CATEGORIES.map((category) => {
              const count = initialBlogs.filter((b) => b.category === category).length;
              if (count === 0) return null;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => setSelectedCategory(category)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition whitespace-nowrap shrink-0 ${
                    selectedCategory === category
                      ? "bg-[#0f2f24] text-white"
                      : "text-[#0f2f24]/75 hover:bg-[#0f2f24]/5"
                  }`}
                >
                  {category} ({count})
                </button>
              );
            })}
          </div>

          <div className="relative w-full lg:w-72">
            <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              placeholder="Search articles..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 pr-8 h-9 text-sm"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-[#0f2f24]"
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Featured Post */}
        {featuredBlog && (
          <Link
            href={`/blogs/${featuredBlog.slug}`}
            className="group block bg-white rounded-2xl border border-[#0f2f24]/10 overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300"
          >
            <div className="grid grid-cols-1 lg:grid-cols-12">
              <div className="relative aspect-[16/10] lg:aspect-auto lg:min-h-[340px] lg:col-span-6 overflow-hidden bg-[#0f2f24]/10">
                <img
                  src={
                    isSafeImageUrl(featuredBlog.coverImageUrl)
                      ? featuredBlog.coverImageUrl
                      : "/kaaba-pilgrims-holy-mosque.jpg"
                  }
                  alt={featuredBlog.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute top-4 left-4 flex items-center gap-2">
                  <span className="text-xs font-semibold bg-[#0f2f24]/90 text-white px-3 py-1 rounded-md backdrop-blur-sm">
                    {featuredBlog.category}
                  </span>
                  {featuredBlog.featured && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold bg-[#c9a24d] text-[#0f2f24] px-2.5 py-1 rounded-md">
                      <Star className="w-3 h-3 fill-current" />
                      Featured
                    </span>
                  )}
                </div>
              </div>

              <div className="lg:col-span-6 p-6 sm:p-8 lg:p-10 flex flex-col justify-center space-y-4">
                <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
                  {featuredBlog.createdAt && (
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-[#c9a24d]" />
                      {formatDate(featuredBlog.createdAt)}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#c9a24d]" />
                    {featuredBlog.readTime}
                  </span>
                </div>

                <h2 className="text-2xl sm:text-3xl font-bold text-[#0f2f24] group-hover:text-[#1b4b3a] transition leading-snug">
                  {featuredBlog.title}
                </h2>

                <p className="text-sm sm:text-base text-muted-foreground leading-relaxed line-clamp-3">
                  {featuredBlog.excerpt}
                </p>

                <div className="pt-2">
                  <span className="inline-flex items-center gap-2 text-sm font-semibold text-[#0f2f24] group-hover:text-[#c9a24d] transition">
                    Read Article
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </span>
                </div>
              </div>
            </div>
          </Link>
        )}

        {/* Empty State */}
        {filteredBlogs.length === 0 ? (
          <div className="bg-white rounded-2xl border border-dashed border-[#0f2f24]/20 py-16 px-6 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-[#f4f7f5] flex items-center justify-center mx-auto text-[#0f2f24]/50">
              <BookOpen className="w-6 h-6" />
            </div>
            <h2 className="text-lg font-semibold text-[#0f2f24]">No articles found</h2>
            <p className="text-sm text-muted-foreground max-w-md mx-auto">
              {initialBlogs.length === 0
                ? "New guides and travel tips will be published here soon."
                : "Try clearing your search or selecting a different topic."}
            </p>
          </div>
        ) : gridBlogs.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {gridBlogs.map((blog) => (
              <Link
                key={blog._id}
                href={`/blogs/${blog.slug}`}
                className="group bg-white rounded-2xl border border-[#0f2f24]/10 overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col"
              >
                <div className="relative aspect-[16/10] bg-[#0f2f24]/10 overflow-hidden">
                  <img
                    src={
                      isSafeImageUrl(blog.coverImageUrl)
                        ? blog.coverImageUrl
                        : "/kaaba-pilgrims-holy-mosque.jpg"
                    }
                    alt={blog.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <span className="absolute top-3 left-3 text-[11px] font-semibold bg-[#0f2f24]/90 text-white px-2.5 py-1 rounded-md backdrop-blur-sm">
                    {blog.category}
                  </span>
                </div>

                <div className="p-5 sm:p-6 flex-1 flex flex-col">
                  <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground mb-2.5">
                    {blog.createdAt && (
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-[#c9a24d]" />
                        {formatDate(blog.createdAt)}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-[#c9a24d]" />
                      {blog.readTime}
                    </span>
                  </div>

                  <h3 className="text-lg font-bold text-[#0f2f24] group-hover:text-[#1b4b3a] transition leading-snug line-clamp-2">
                    {blog.title}
                  </h3>

                  <p className="text-sm text-muted-foreground leading-relaxed line-clamp-3 mt-2 flex-1">
                    {blog.excerpt}
                  </p>

                  <div className="pt-4 mt-4 border-t border-border">
                    <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0f2f24] group-hover:text-[#c9a24d] transition">
                      Read more
                      <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        ) : null}
      </section>

      <Footer />
    </main>
  );
}
