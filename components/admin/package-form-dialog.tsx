"use client";

import { useEffect, useRef, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  AMENITY_PRESETS,
  CATEGORY_DEFAULT_IMAGES,
  PACKAGE_TIERS,
  TIER_LABELS,
  isSafeImageUrl,
  type PackageTier,
  type TravelPackageDTO,
} from "@/lib/package-constants";
import {
  ImagePlus,
  Loader2,
  Plus,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";

interface PackageFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingPackage: TravelPackageDTO | null;
  cloudinaryConfigured: boolean;
  authHeaders: () => Record<string, string>;
  onSaved: (pkg: TravelPackageDTO, isEdit: boolean) => void;
}

export function PackageFormDialog({
  open,
  onOpenChange,
  editingPackage,
  cloudinaryConfigured,
  authHeaders,
  onSaved,
}: PackageFormDialogProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [tier, setTier] = useState<PackageTier>("5-star");
  const [nights, setNights] = useState("");
  const [hotel, setHotel] = useState("");
  const [price, setPrice] = useState("");
  const [amenities, setAmenities] = useState<string[]>([]);
  const [amenityDraft, setAmenityDraft] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [imagePublicId, setImagePublicId] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [featured, setFeatured] = useState(false);
  const [sortOrder, setSortOrder] = useState(0);

  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setError("");
    setAmenityDraft("");

    if (editingPackage) {
      setTier(editingPackage.tier);
      setNights(editingPackage.nights);
      setHotel(editingPackage.hotel);
      setPrice(editingPackage.price);
      setAmenities(editingPackage.amenities ?? []);
      setImageUrl(editingPackage.imageUrl ?? "");
      setImagePublicId(editingPackage.imagePublicId ?? "");
      setIsActive(Boolean(editingPackage.isActive));
      setFeatured(Boolean(editingPackage.featured));
      setSortOrder(editingPackage.sortOrder ?? 0);
    } else {
      setTier("5-star");
      setNights("");
      setHotel("");
      setPrice("");
      setAmenities([
        "Return Flight Tickets",
        "Visa Assistance",
        "All Ground Transport",
        "Ziarats & Umrah Guidance",
      ]);
      setImageUrl(CATEGORY_DEFAULT_IMAGES["5-star"]);
      setImagePublicId("");
      setIsActive(true);
      setFeatured(false);
      setSortOrder(0);
    }
  }, [open, editingPackage]);

  function addAmenity(value?: string) {
    const cleaned = (value ?? amenityDraft).trim();
    if (!cleaned) return;
    if (amenities.some((item) => item.toLowerCase() === cleaned.toLowerCase())) {
      setAmenityDraft("");
      return;
    }
    if (amenities.length >= 20) {
      setError("You can add up to 20 amenities per package.");
      return;
    }
    setAmenities((prev) => [...prev, cleaned]);
    setAmenityDraft("");
  }

  function removeAmenity(index: number) {
    setAmenities((prev) => prev.filter((_, i) => i !== index));
  }

  async function handleFileUpload(file: File | null) {
    if (!file) return;
    setError("");

    const allowed = ["image/jpeg", "image/png", "image/webp"];
    if (!allowed.includes(file.type)) {
      setError("Please upload a JPG, PNG, or WEBP image.");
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
        setError(data?.error || "Image upload failed.");
        return;
      }

      setImageUrl(data.url);
      setImagePublicId(data.publicId || "");
    } catch {
      setError("Network error while uploading image.");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (!nights.trim() || !hotel.trim() || !price.trim()) {
      setError("Please fill in duration/title, hotel description, and price.");
      return;
    }
    if (amenities.length === 0) {
      setError("Add at least one amenity to the package.");
      return;
    }
    if (!isSafeImageUrl(imageUrl)) {
      setError("Please upload an image or provide a valid https:// or local /image URL.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        tier,
        nights: nights.trim(),
        hotel: hotel.trim(),
        price: price.trim(),
        amenities,
        imageUrl: imageUrl.trim(),
        imagePublicId: imagePublicId.trim(),
        isActive,
        featured,
        sortOrder: Number.isFinite(sortOrder) ? Math.max(0, Math.min(9999, Math.trunc(sortOrder))) : 0,
      };

      const isEdit = Boolean(editingPackage?._id);
      const endpoint = isEdit
        ? `/api/packages/${editingPackage!._id}`
        : "/api/packages";

      const res = await fetch(endpoint, {
        method: isEdit ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "XMLHttpRequest",
          ...authHeaders(),
        },
        credentials: "include",
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Could not save package.");
        return;
      }

      onSaved(data.package, isEdit);
      onOpenChange(false);
    } catch {
      setError("Network error while saving package.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto p-0 gap-0 border-[#c9a24d]/30">
        <DialogHeader className="px-6 pt-6 pb-4 bg-[#0f2f24] text-white">
          <DialogTitle className="text-xl font-semibold text-white">
            {editingPackage ? "Edit Package" : "Add New Package"}
          </DialogTitle>
          <DialogDescription className="text-white/75">
            Upload a Cloudinary image and configure pricing, tier, and included amenities.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 bg-white">
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="pkg-tier" className="text-[#0f2f24] font-medium">
                Package Category
              </Label>
              <select
                id="pkg-tier"
                value={tier}
                onChange={(e) => {
                  const nextTier = e.target.value as PackageTier;
                  setTier(nextTier);
                  if (!editingPackage && !imagePublicId && (!imageUrl || Object.values(CATEGORY_DEFAULT_IMAGES).includes(imageUrl))) {
                    setImageUrl(CATEGORY_DEFAULT_IMAGES[nextTier]);
                  }
                }}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-[#0f2f24] focus:outline-none focus:ring-2 focus:ring-[#0f2f24]/25"
              >
                {PACKAGE_TIERS.map((value) => (
                  <option key={value} value={value}>
                    {TIER_LABELS[value]}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="pkg-price" className="text-[#0f2f24] font-medium">
                Price
              </Label>
              <Input
                id="pkg-price"
                placeholder="e.g. £899"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="pkg-nights" className="text-[#0f2f24] font-medium">
                Duration / Title
              </Label>
              <Input
                id="pkg-nights"
                placeholder={tier === "halal-tours" ? "e.g. Umrah + Dubai" : "e.g. 10 Nights"}
                value={nights}
                onChange={(e) => setNights(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="pkg-sort" className="text-[#0f2f24] font-medium">
                Display Order
              </Label>
              <Input
                id="pkg-sort"
                type="number"
                min={0}
                max={9999}
                value={sortOrder}
                onChange={(e) => setSortOrder(Number(e.target.value) || 0)}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="pkg-hotel" className="text-[#0f2f24] font-medium">
              Hotel / Subtitle
            </Label>
            <Input
              id="pkg-hotel"
              placeholder="e.g. 5 Star Hotels In Makkah & Madinah"
              value={hotel}
              onChange={(e) => setHotel(e.target.value)}
              required
            />
          </div>

          {/* Image Upload (Cloudinary) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label className="text-[#0f2f24] font-medium">Package Image (Cloudinary)</Label>
              {!cloudinaryConfigured && (
                <span className="text-xs text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded">
                  Cloudinary keys not set — paste URL or configure .env
                </span>
              )}
            </div>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                const dropped = e.dataTransfer.files?.[0] ?? null;
                void handleFileUpload(dropped);
              }}
              className={`rounded-xl border-2 border-dashed p-4 transition ${
                isDragging
                  ? "border-[#c9a24d] bg-[#c9a24d]/10"
                  : "border-[#0f2f24]/20 bg-[#f6f9f7]"
              }`}
            >
              <div className="flex flex-col sm:flex-row gap-4 items-center">
                <div className="relative h-28 w-full sm:w-40 shrink-0 rounded-lg overflow-hidden bg-[#0f2f24]/10 border border-[#0f2f24]/10 flex items-center justify-center">
                  {imageUrl && isSafeImageUrl(imageUrl) ? (
                    <img
                      src={imageUrl}
                      alt="Package preview"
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

                <div className="flex-1 w-full space-y-2 text-center sm:text-left">
                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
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
                      disabled={uploading || !cloudinaryConfigured}
                      onClick={() => fileInputRef.current?.click()}
                      className="border-[#0f2f24]/25 text-[#0f2f24] hover:bg-[#0f2f24] hover:text-white"
                    >
                      <UploadCloud className="w-4 h-4 mr-2" />
                      {uploading ? "Uploading..." : "Upload to Cloudinary"}
                    </Button>
                    {imageUrl && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setImageUrl("");
                          setImagePublicId("");
                        }}
                        className="text-red-600 hover:text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="w-4 h-4 mr-1" />
                        Clear
                      </Button>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Drag & drop JPG, PNG, or WEBP (max 4 MB). Automatically optimized via Cloudinary.
                  </p>
                  <Input
                    placeholder="Or enter an https:// image URL or local path like /4.jpg"
                    value={imageUrl}
                    onChange={(e) => {
                      setImageUrl(e.target.value);
                      if (imagePublicId) setImagePublicId("");
                    }}
                    className="h-9 text-xs bg-white"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Amenities */}
          <div className="space-y-2">
            <Label className="text-[#0f2f24] font-medium">Included Amenities</Label>
            <div className="flex gap-2">
              <Input
                placeholder="Type an amenity and press Enter"
                value={amenityDraft}
                onChange={(e) => setAmenityDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addAmenity();
                  }
                }}
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => addAmenity()}
                className="shrink-0 border-[#0f2f24]/25 text-[#0f2f24]"
              >
                <Plus className="w-4 h-4 mr-1" />
                Add
              </Button>
            </div>

            <div className="flex flex-wrap gap-1.5 pt-1">
              {AMENITY_PRESETS.filter(
                (preset) => !amenities.some((a) => a.toLowerCase() === preset.toLowerCase())
              )
                .slice(0, 5)
                .map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => addAmenity(preset)}
                    className="text-xs px-2.5 py-1 rounded-md border border-[#0f2f24]/15 text-[#0f2f24]/75 hover:bg-[#0f2f24]/5 transition"
                  >
                    + {preset}
                  </button>
                ))}
            </div>

            {amenities.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-2">
                {amenities.map((item, idx) => (
                  <span
                    key={`${item}-${idx}`}
                    className="inline-flex items-center gap-1.5 text-xs font-medium bg-[#0f2f24] text-white px-2.5 py-1.5 rounded-md"
                  >
                    {item}
                    <button
                      type="button"
                      onClick={() => removeAmenity(idx)}
                      className="text-white/70 hover:text-[#c9a24d]"
                      aria-label={`Remove ${item}`}
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Toggles */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div className="flex items-center justify-between rounded-lg border border-border px-4 py-3">
              <div>
                <p className="text-sm font-medium text-[#0f2f24]">Published</p>
                <p className="text-xs text-muted-foreground">Visible on the public website</p>
              </div>
              <Switch checked={isActive} onCheckedChange={setIsActive} />
            </div>

            <div className="flex items-center justify-between rounded-lg border border-border px-4 py-3">
              <div>
                <p className="text-sm font-medium text-[#0f2f24]">Featured</p>
                <p className="text-xs text-muted-foreground">Highlight inside admin list</p>
              </div>
              <Switch checked={featured} onCheckedChange={setFeatured} />
            </div>
          </div>

          <DialogFooter className="pt-2 gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={saving || uploading}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={saving || uploading}
              className="bg-[#0f2f24] hover:bg-[#194637] text-white px-6"
            >
              {saving ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : editingPackage ? (
                "Save Changes"
              ) : (
                "Create Package"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
