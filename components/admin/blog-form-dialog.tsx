"use client";

import { useEffect, useRef, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  BLOG_CATEGORIES,
  estimateReadTime,
  slugifyTitle,
  type BlogCategory,
  type BlogDTO,
} from "@/lib/blog-constants";
import { isSafeImageUrl } from "@/lib/package-constants";
import {
  AlertCircle,
  Bold,
  Heading2,
  Heading3,
  ImagePlus,
  List,
  Loader2,
  Trash2,
  UploadCloud,
} from "lucide-react";

interface BlogFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingBlog: BlogDTO | null;
  uploadsEnabled: boolean;
  authHeaders: () => Record<string, string>;
  onSaved: (blog: BlogDTO, isEdit: boolean) => void;
}

export function BlogFormDialog({
  open,
  onOpenChange,
  editingBlog,
  uploadsEnabled,
  authHeaders,
  onSaved,
}: BlogFormDialogProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const contentRef = useRef<HTMLTextAreaElement | null>(null);

  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [category, setCategory] = useState<BlogCategory>("Umrah Guide");
  const [author, setAuthor] = useState("Al Mumin Travels Team");
  const [excerpt, setExcerpt] = useState("");
  const [content, setContent] = useState("");
  const [coverImageUrl, setCoverImageUrl] = useState("/kaaba-pilgrims-holy-mosque.jpg");
  const [coverImagePublicId, setCoverImagePublicId] = useState("");
  const [isPublished, setIsPublished] = useState(true);
  const [featured, setFeatured] = useState(false);

  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setError("");
    if (editingBlog) {
      setTitle(editingBlog.title);
      setSlug(editingBlog.slug);
      setSlugTouched(true);
      setCategory(editingBlog.category);
      setAuthor(editingBlog.author || "Al Mumin Travels Team");
      setExcerpt(editingBlog.excerpt);
      setContent(editingBlog.content);
      setCoverImageUrl(editingBlog.coverImageUrl || "/kaaba-pilgrims-holy-mosque.jpg");
      setCoverImagePublicId(editingBlog.coverImagePublicId || "");
      setIsPublished(Boolean(editingBlog.isPublished));
      setFeatured(Boolean(editingBlog.featured));
    } else {
      setTitle("");
      setSlug("");
      setSlugTouched(false);
      setCategory("Umrah Guide");
      setAuthor("Al Mumin Travels Team");
      setExcerpt("");
      setContent("");
      setCoverImageUrl("/kaaba-pilgrims-holy-mosque.jpg");
      setCoverImagePublicId("");
      setIsPublished(true);
      setFeatured(false);
    }
  }, [open, editingBlog]);

  function insertFormatting(prefix: string, suffix = "") {
    const el = contentRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = content.slice(start, end) || "text";
    const replacement = `${prefix}${selected}${suffix}`;
    const next = content.slice(0, start) + replacement + content.slice(end);
    setContent(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + prefix.length, start + prefix.length + selected.length);
    });
  }

  async function handleFileUpload(file: File | null) {
    if (!file) return;
    setError("");
    const allowed = ["image/jpeg", "image/png", "image/webp"];
    if (!allowed.includes(file.type)) {
      setError("Please choose a JPG, PNG, or WEBP image.");
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setError("Image size must be 4 MB or less.");
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/upload", {
        method: "POST",
        headers: {
          ...authHeaders(),
          "X-Requested-With": "XMLHttpRequest",
        },
        body: formData,
        credentials: "include",
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Photo upload failed.");
        return;
      }
      setCoverImageUrl(data.url);
      setCoverImagePublicId(data.publicId || "");
    } catch {
      setError("Network error while uploading photo.");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    const finalSlug = slugifyTitle(slug || title);
    if (!title.trim() || !finalSlug || !excerpt.trim() || !content.trim()) {
      setError("Please fill in the title, summary, and article content.");
      return;
    }
    if (!isSafeImageUrl(coverImageUrl)) {
      setError("Please upload a cover photo or enter a valid image link.");
      return;
    }

    setSaving(true);
    try {
      const isEdit = Boolean(editingBlog?._id);
      const res = await fetch(isEdit ? `/api/blogs/${editingBlog!._id}` : "/api/blogs", {
        method: isEdit ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "XMLHttpRequest",
          ...authHeaders(),
        },
        credentials: "include",
        body: JSON.stringify({
          title: title.trim(),
          slug: finalSlug,
          category,
          author: author.trim() || "Al Mumin Travels Team",
          excerpt: excerpt.trim(),
          content: content.trim(),
          readTime: estimateReadTime(content),
          coverImageUrl: coverImageUrl.trim(),
          coverImagePublicId: coverImagePublicId.trim(),
          isPublished,
          featured,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Could not save blog post.");
        return;
      }
      onSaved(data.blog, isEdit);
      onOpenChange(false);
    } catch {
      setError("Network error while saving blog post.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100%-1rem)] sm:w-[calc(100%-2rem)] sm:max-w-3xl lg:max-w-5xl xl:max-w-6xl max-h-[92vh] p-0 gap-0 overflow-hidden flex flex-col border-[#c9a24d]/30 rounded-2xl [&_[data-slot=dialog-close]]:text-white/80 [&_[data-slot=dialog-close]]:hover:text-white">
        <DialogHeader className="px-5 sm:px-6 pt-5 pb-4 bg-[#0f2f24] text-white shrink-0 text-left">
          <DialogTitle className="text-lg sm:text-xl font-semibold text-white">
            {editingBlog ? "Edit Blog Post" : "Write New Blog Post"}
          </DialogTitle>
          <DialogDescription className="text-white/75 text-xs sm:text-sm">
            Share Umrah guides, Hajj tips, and travel updates on your website blog.
          </DialogDescription>
        </DialogHeader>

        <form id="blog-form" onSubmit={handleSubmit} className="flex-1 overflow-y-auto bg-white">
          <div className="p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Main Editor Column */}
            <div className="lg:col-span-8 space-y-5">
              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 flex items-start gap-2"
                >
                  <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="blog-title" className="text-[#0f2f24] font-semibold text-sm">
                  Article Title
                </Label>
                <Input
                  id="blog-title"
                  placeholder="e.g. First-Time Umrah Checklist for UK Pilgrims"
                  value={title}
                  onChange={(e) => {
                    const nextTitle = e.target.value;
                    setTitle(nextTitle);
                    if (!slugTouched) {
                      setSlug(slugifyTitle(nextTitle));
                    }
                  }}
                  className="h-11 text-base"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="blog-slug" className="text-[#0f2f24] font-semibold text-sm">
                    Page Link (Slug)
                  </Label>
                  <Input
                    id="blog-slug"
                    placeholder="first-time-umrah-checklist"
                    value={slug}
                    onChange={(e) => {
                      setSlugTouched(true);
                      setSlug(e.target.value);
                    }}
                    className="h-10 text-sm"
                    required
                  />
                  <p className="text-[11px] text-muted-foreground truncate">
                    /blogs/{slugifyTitle(slug || title) || "your-post-link"}
                  </p>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="blog-category" className="text-[#0f2f24] font-semibold text-sm">
                    Category
                  </Label>
                  <select
                    id="blog-category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as BlogCategory)}
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-[#0f2f24] focus:outline-none focus:ring-2 focus:ring-[#0f2f24]/25"
                  >
                    {BLOG_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="blog-excerpt" className="text-[#0f2f24] font-semibold text-sm">
                  Short Summary
                </Label>
                <Textarea
                  id="blog-excerpt"
                  rows={2}
                  maxLength={360}
                  placeholder="Write a 1–2 sentence preview shown on the blog listing page and search results."
                  value={excerpt}
                  onChange={(e) => setExcerpt(e.target.value)}
                  required
                />
                <p className="text-[11px] text-muted-foreground text-right">
                  {excerpt.length}/360
                </p>
              </div>

              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Label htmlFor="blog-content" className="text-[#0f2f24] font-semibold text-sm">
                    Article Content
                  </Label>
                  <div className="flex items-center gap-1 rounded-lg border border-border bg-[#f6f9f7] p-0.5">
                    <button
                      type="button"
                      onClick={() => insertFormatting("\n\n## ")}
                      className="p-1.5 rounded hover:bg-white text-[#0f2f24]"
                      title="Add section heading"
                      aria-label="Add heading"
                    >
                      <Heading2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => insertFormatting("\n\n### ")}
                      className="p-1.5 rounded hover:bg-white text-[#0f2f24]"
                      title="Add subheading"
                      aria-label="Add subheading"
                    >
                      <Heading3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => insertFormatting("**", "**")}
                      className="p-1.5 rounded hover:bg-white text-[#0f2f24]"
                      title="Bold text"
                      aria-label="Bold text"
                    >
                      <Bold className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => insertFormatting("\n- ")}
                      className="p-1.5 rounded hover:bg-white text-[#0f2f24]"
                      title="Bullet item"
                      aria-label="Add bullet point"
                    >
                      <List className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <Textarea
                  ref={contentRef}
                  id="blog-content"
                  rows={12}
                  placeholder={
                    "Write your article here...\n\nUse blank lines between paragraphs, ## for headings, and - for bullet points."
                  }
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  className="leading-relaxed"
                  required
                />
                <p className="text-[11px] text-muted-foreground">
                  Estimated reading time: {estimateReadTime(content)}
                </p>
              </div>
            </div>

            {/* Right Sidebar Column */}
            <div className="lg:col-span-4 space-y-5">
              {/* Cover Photo */}
              <div className="space-y-2">
                <Label className="text-[#0f2f24] font-semibold text-sm">Cover Photo</Label>
                <div className="rounded-xl border border-border bg-[#f6f9f7] p-3 space-y-3">
                  <div className="relative aspect-[16/10] w-full rounded-lg overflow-hidden bg-[#0f2f24]/10 flex items-center justify-center">
                    {coverImageUrl && isSafeImageUrl(coverImageUrl) ? (
                      <img
                        src={coverImageUrl}
                        alt="Cover preview"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <ImagePlus className="w-7 h-7 text-[#0f2f24]/40" />
                    )}
                    {uploading && (
                      <div className="absolute inset-0 bg-[#0f2f24]/70 flex items-center justify-center text-white">
                        <Loader2 className="w-6 h-6 animate-spin" />
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={(e) => void handleFileUpload(e.target.files?.[0] ?? null)}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={uploading || !uploadsEnabled}
                      onClick={() => fileInputRef.current?.click()}
                      className="flex-1 h-9 border-[#0f2f24]/25 text-[#0f2f24]"
                    >
                      <UploadCloud className="w-4 h-4 mr-1.5" />
                      {uploading ? "Uploading..." : "Upload Photo"}
                    </Button>
                    {coverImageUrl && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setCoverImageUrl("");
                          setCoverImagePublicId("");
                        }}
                        className="h-9 text-red-600 hover:bg-red-50"
                        aria-label="Remove cover photo"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    )}
                  </div>

                  <Input
                    placeholder="Or paste image link (https://... or /4.jpg)"
                    value={coverImageUrl}
                    onChange={(e) => {
                      setCoverImageUrl(e.target.value);
                      if (coverImagePublicId) setCoverImagePublicId("");
                    }}
                    className="h-9 text-xs bg-white"
                  />
                  {!uploadsEnabled && (
                    <p className="text-[11px] text-amber-700">
                      Direct upload unavailable — paste an image link above.
                    </p>
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="blog-author" className="text-[#0f2f24] font-semibold text-sm">
                  Author Name
                </Label>
                <Input
                  id="blog-author"
                  placeholder="Al Mumin Travels Team"
                  value={author}
                  onChange={(e) => setAuthor(e.target.value)}
                  className="h-10"
                />
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between rounded-xl border border-border px-4 py-3">
                  <div>
                    <p className="text-sm font-medium text-[#0f2f24]">Published</p>
                    <p className="text-[11px] text-muted-foreground">Visible on the blog page</p>
                  </div>
                  <Switch checked={isPublished} onCheckedChange={setIsPublished} />
                </div>

                <div className="flex items-center justify-between rounded-xl border border-border px-4 py-3">
                  <div>
                    <p className="text-sm font-medium text-[#0f2f24]">Featured</p>
                    <p className="text-[11px] text-muted-foreground">Highlight at top of blog</p>
                  </div>
                  <Switch checked={featured} onCheckedChange={setFeatured} />
                </div>
              </div>
            </div>
          </div>
        </form>

        <div className="px-5 sm:px-6 py-4 bg-[#f6f9f7] border-t border-border flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-2 shrink-0">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={saving || uploading}
            className="h-10 w-full sm:w-auto"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            form="blog-form"
            disabled={saving || uploading}
            className="bg-[#0f2f24] hover:bg-[#194637] text-white px-6 h-10 w-full sm:w-auto"
          >
            {saving ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Saving...
              </>
            ) : editingBlog ? (
              "Save Post"
            ) : (
              "Publish Post"
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
