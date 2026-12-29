"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  BLOG_CATEGORIES,
  type BlogCategory,
  type BlogDTO,
} from "@/lib/blog-constants";
import { isSafeImageUrl } from "@/lib/package-constants";
import {
  BookOpen,
  Clock,
  ExternalLink,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Loader2,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { BlogFormDialog } from "./blog-form-dialog";

interface BlogsManagerProps {
  dbConnected: boolean;
  uploadsEnabled: boolean;
  authHeaders: () => Record<string, string>;
  onNotice: (type: "ok" | "error", text: string) => void;
}

export function BlogsManager({
  dbConnected,
  uploadsEnabled,
  authHeaders,
  onNotice,
}: BlogsManagerProps) {
  const [blogs, setBlogs] = useState<BlogDTO[]>([]);
  const [loading, setLoading] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<"all" | BlogCategory>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editingBlog, setEditingBlog] = useState<BlogDTO | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<BlogDTO | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [seeding, setSeeding] = useState(false);

  const fetchBlogs = useCallback(async () => {
    if (!dbConnected) return;
    setLoading(true);
    try {
      const res = await fetch("/api/blogs?all=true", {
        cache: "no-store",
        headers: authHeaders(),
        credentials: "include",
      });
      const data = await res.json();
      if (res.ok && Array.isArray(data.blogs)) {
        setBlogs(data.blogs);
      }
    } catch {
      onNotice("error", "Could not load blog posts right now.");
    } finally {
      setLoading(false);
    }
  }, [dbConnected, authHeaders, onNotice]);

  useEffect(() => {
    void fetchBlogs();
  }, [fetchBlogs]);

  async function handleLoadStarterBlogs() {
    setSeeding(true);
    try {
      const res = await fetch("/api/admin/seed-blogs", {
        method: "POST",
        headers: {
          "X-Requested-With": "XMLHttpRequest",
          ...authHeaders(),
        },
        credentials: "include",
      });
      const data = await res.json();
      if (!res.ok) {
        onNotice("error", data?.error || "Could not load starter posts.");
        return;
      }
      onNotice("ok", data?.message || "Starter blog posts loaded.");
      await fetchBlogs();
    } catch {
      onNotice("error", "Network error while loading starter posts.");
    } finally {
      setSeeding(false);
    }
  }

  async function handleTogglePublish(blog: BlogDTO) {
    try {
      const res = await fetch(`/api/blogs/${blog._id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "XMLHttpRequest",
          ...authHeaders(),
        },
        credentials: "include",
        body: JSON.stringify({
          title: blog.title,
          slug: blog.slug,
          category: blog.category,
          author: blog.author,
          excerpt: blog.excerpt,
          content: blog.content,
          readTime: blog.readTime,
          coverImageUrl: blog.coverImageUrl,
          coverImagePublicId: blog.coverImagePublicId ?? "",
          isPublished: !blog.isPublished,
          featured: blog.featured,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onNotice("error", data?.error || "Could not update post status.");
        return;
      }
      setBlogs((prev) => prev.map((b) => (b._id === blog._id ? data.blog : b)));
      onNotice(
        "ok",
        data.blog.isPublished
          ? `"${blog.title}" is now published.`
          : `"${blog.title}" moved to drafts.`
      );
    } catch {
      onNotice("error", "Network error while updating post.");
    }
  }

  async function handleDeleteConfirm() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/blogs/${deleteTarget._id}`, {
        method: "DELETE",
        headers: {
          "X-Requested-With": "XMLHttpRequest",
          ...authHeaders(),
        },
        credentials: "include",
      });
      const data = await res.json();
      if (!res.ok) {
        onNotice("error", data?.error || "Could not delete post.");
        return;
      }
      setBlogs((prev) => prev.filter((b) => b._id !== deleteTarget._id));
      onNotice("ok", `Deleted "${deleteTarget.title}".`);
      setDeleteTarget(null);
    } catch {
      onNotice("error", "Network error while deleting post.");
    } finally {
      setDeleting(false);
    }
  }

  const filteredBlogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return blogs.filter((b) => {
      if (categoryFilter !== "all" && b.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        b.title.toLowerCase().includes(q) ||
        b.excerpt.toLowerCase().includes(q) ||
        b.category.toLowerCase().includes(q)
      );
    });
  }, [blogs, categoryFilter, searchQuery]);

  return (
    <div className="space-y-5">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#0f2f24]/60">
            Publish guides and travel articles
          </p>
          <h2 className="text-2xl sm:text-3xl font-semibold text-[#0f2f24] mt-0.5 tracking-tight">
            Blog Posts
          </h2>
        </div>

        <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
          {dbConnected && blogs.length === 0 && !loading && (
            <Button
              variant="outline"
              disabled={seeding}
              onClick={() => void handleLoadStarterBlogs()}
              className="border-[#0f2f24]/25 text-[#0f2f24] h-10 w-full sm:w-auto"
            >
              <Sparkles className="w-4 h-4 mr-2 text-[#c9a24d]" />
              {seeding ? "Loading..." : "Load Starter Posts"}
            </Button>
          )}
          <Button
            disabled={!dbConnected}
            onClick={() => {
              setEditingBlog(null);
              setFormOpen(true);
            }}
            className="bg-[#c9a24d] hover:bg-[#b8923f] text-[#0f2f24] font-semibold h-10 px-5 w-full sm:w-auto"
          >
            <Plus className="w-4 h-4 mr-1.5" />
            New Blog Post
          </Button>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="bg-white rounded-2xl border border-border p-3 sm:p-4 space-y-3 lg:space-y-0 lg:flex lg:items-center lg:justify-between lg:gap-4 shadow-sm">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <button
            type="button"
            onClick={() => setCategoryFilter("all")}
            className={`px-3 py-2 rounded-lg text-xs font-medium transition whitespace-nowrap shrink-0 ${
              categoryFilter === "all"
                ? "bg-[#0f2f24] text-white"
                : "text-[#0f2f24]/75 hover:bg-[#0f2f24]/5"
            }`}
          >
            All ({blogs.length})
          </button>
          {BLOG_CATEGORIES.map((cat) => {
            const count = blogs.filter((b) => b.category === cat).length;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-3 py-2 rounded-lg text-xs font-medium transition whitespace-nowrap shrink-0 ${
                  categoryFilter === cat
                    ? "bg-[#0f2f24] text-white"
                    : "text-[#0f2f24]/75 hover:bg-[#0f2f24]/5"
                }`}
              >
                {cat} ({count})
              </button>
            );
          })}
        </div>

        <div className="relative w-full lg:w-64">
          <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <Input
            placeholder="Search posts..."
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

      {/* Content */}
      {loading ? (
        <div className="py-16 flex flex-col items-center justify-center gap-3 text-muted-foreground">
          <Loader2 className="w-6 h-6 animate-spin text-[#0f2f24]" />
          <span className="text-sm">Loading blog posts...</span>
        </div>
      ) : filteredBlogs.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-[#0f2f24]/20 py-14 px-6 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-[#f4f7f5] flex items-center justify-center mx-auto text-[#0f2f24]/50">
            <BookOpen className="w-6 h-6" />
          </div>
          <p className="text-lg font-semibold text-[#0f2f24]">
            {!dbConnected
              ? "Database unavailable"
              : blogs.length === 0
                ? "No blog posts yet"
                : "No matching posts"}
          </p>
          <p className="text-sm text-muted-foreground max-w-md mx-auto">
            {!dbConnected
              ? "Blog posts will appear here once the database is connected."
              : blogs.length === 0
                ? "Write your first article or load the starter travel guides in one click."
                : "Try clearing your search or switching category."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5">
          {filteredBlogs.map((blog) => (
            <div
              key={blog._id}
              className={`bg-white rounded-2xl border overflow-hidden shadow-sm hover:shadow-md transition flex flex-col ${
                blog.isPublished ? "border-border" : "border-border opacity-75"
              }`}
            >
              <div className="relative aspect-[16/10] bg-[#0f2f24]/10 overflow-hidden">
                {blog.coverImageUrl && isSafeImageUrl(blog.coverImageUrl) ? (
                  <img
                    src={blog.coverImageUrl}
                    alt={blog.title}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                    <ImageIcon className="w-8 h-8" />
                  </div>
                )}

                <div className="absolute top-3 left-3 flex flex-wrap items-center gap-1.5 max-w-[70%]">
                  <span className="text-[11px] font-semibold bg-[#0f2f24]/90 text-white px-2.5 py-1 rounded-md backdrop-blur-sm">
                    {blog.category}
                  </span>
                  {blog.featured && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold bg-[#c9a24d] text-[#0f2f24] px-2 py-1 rounded-md">
                      <Star className="w-3 h-3 fill-current" />
                      Featured
                    </span>
                  )}
                </div>

                <span
                  className={`absolute top-3 right-3 text-[11px] font-semibold px-2.5 py-1 rounded-md ${
                    blog.isPublished
                      ? "bg-emerald-600 text-white"
                      : "bg-slate-700 text-white"
                  }`}
                >
                  {blog.isPublished ? "Published" : "Draft"}
                </span>
              </div>

              <div className="p-4 sm:p-5 flex-1 flex flex-col">
                <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1.5">
                  <Clock className="w-3.5 h-3.5 text-[#c9a24d]" />
                  <span>{blog.readTime}</span>
                </div>
                <h3 className="text-base font-semibold text-[#0f2f24] leading-snug line-clamp-2">
                  {blog.title}
                </h3>
                <p className="text-xs text-muted-foreground line-clamp-2 mt-1.5 flex-1">
                  {blog.excerpt}
                </p>

                <div className="pt-4 mt-4 border-t border-border flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => void handleTogglePublish(blog)}
                      className="h-9 text-xs text-[#0f2f24] px-2.5"
                    >
                      {blog.isPublished ? (
                        <>
                          <EyeOff className="w-3.5 h-3.5 mr-1.5" />
                          Draft
                        </>
                      ) : (
                        <>
                          <Eye className="w-3.5 h-3.5 mr-1.5" />
                          Publish
                        </>
                      )}
                    </Button>
                    {blog.isPublished && (
                      <Link href={`/blogs/${blog.slug}`} target="_blank" rel="noopener noreferrer">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-9 px-2 text-[#0f2f24]/70 hover:text-[#0f2f24]"
                          aria-label={`View ${blog.title}`}
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </Button>
                      </Link>
                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setEditingBlog(blog);
                        setFormOpen(true);
                      }}
                      className="h-9 px-3 text-xs border-[#0f2f24]/20 text-[#0f2f24]"
                    >
                      <Pencil className="w-3.5 h-3.5 mr-1" />
                      Edit
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setDeleteTarget(blog)}
                      className="h-9 px-2 text-red-600 hover:text-red-700 hover:bg-red-50"
                      aria-label={`Delete ${blog.title}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <BlogFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        editingBlog={editingBlog}
        uploadsEnabled={uploadsEnabled}
        authHeaders={authHeaders}
        onSaved={(saved, isEdit) => {
          setBlogs((prev) =>
            isEdit
              ? prev.map((b) => (b._id === saved._id ? saved : b))
              : [saved, ...prev]
          );
          onNotice(
            "ok",
            isEdit ? `Updated "${saved.title}".` : `Created "${saved.title}".`
          );
        }}
      />

      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent className="w-[calc(100%-1.5rem)] sm:max-w-md rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete blog post?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes <strong>{deleteTarget?.title}</strong> and its
              cover photo if one was uploaded.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-col-reverse sm:flex-row gap-2">
            <AlertDialogCancel disabled={deleting} className="mt-0">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={deleting}
              onClick={(e) => {
                e.preventDefault();
                void handleDeleteConfirm();
              }}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              {deleting ? "Deleting..." : "Delete Post"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
