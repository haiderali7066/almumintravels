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
import {
  CATEGORY_DEFAULT_IMAGES,
  CATEGORY_FORM_CONFIG,
  PACKAGE_TIERS,
  TIER_LABELS,
  isSafeImageUrl,
  type PackageTier,
  type TravelPackageDTO,
} from "@/lib/package-constants";
import {
  AlertCircle,
  Check,
  ImagePlus,
  Loader2,
  Plus,
  Star,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";

interface PackageFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingPackage: TravelPackageDTO | null;
  defaultTier?: PackageTier;
  uploadsEnabled: boolean;
  authHeaders: () => Record<string, string>;
  onSaved: (pkg: TravelPackageDTO, isEdit: boolean) => void;
}

export function PackageFormDialog({
  open,
  onOpenChange,
  editingPackage,
  defaultTier = "5-star",
  uploadsEnabled,
  authHeaders,
  onSaved,
}: PackageFormDialogProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [tier, setTier] = useState<PackageTier>(defaultTier);
  const [nights, setNights] = useState("");
  const [hotel, setHotel] = useState("");
  const [price, setPrice] = useState("");
  const [destination, setDestination] = useState("");
  const [hajjStandard, setHajjStandard] = useState("");
  const [amenities, setAmenities] = useState<string[]>([]);
  const [amenitiesTouched, setAmenitiesTouched] = useState(false);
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

  const config = CATEGORY_FORM_CONFIG[tier];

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
      setAmenitiesTouched(true);
      setImageUrl(editingPackage.imageUrl ?? "");
      setImagePublicId(editingPackage.imagePublicId ?? "");
      setIsActive(Boolean(editingPackage.isActive));
      setFeatured(Boolean(editingPackage.featured));
      setSortOrder(editingPackage.sortOrder ?? 0);

      // Derive helpful category-specific fields when editing
      if (editingPackage.tier === "halal-tours") {
        const match = editingPackage.nights.match(/\+\s*(.+)$/);
        setDestination(match ? match[1].trim() : "");
      } else {
        setDestination("");
      }
      if (editingPackage.tier === "hajj") {
        const stdMatch = editingPackage.hotel.match(/\b(5 Star|4 Star|3 Star|VIP Executive)\b/i);
        setHajjStandard(stdMatch ? stdMatch[1] : "");
      } else {
        setHajjStandard("");
      }
    } else {
      const startTier = defaultTier;
      const startConfig = CATEGORY_FORM_CONFIG[startTier];
      setTier(startTier);
      setNights("");
      setHotel("");
      setPrice("");
      setDestination("");
      setHajjStandard("");
      setAmenities([...startConfig.defaultAmenities]);
      setAmenitiesTouched(false);
      setImageUrl(CATEGORY_DEFAULT_IMAGES[startTier]);
      setImagePublicId("");
      setIsActive(true);
      setFeatured(false);
      setSortOrder(0);
    }
  }, [open, editingPackage, defaultTier]);

  function handleCategoryChange(nextTier: PackageTier) {
    setTier(nextTier);
    setError("");
    const nextConfig = CATEGORY_FORM_CONFIG[nextTier];

    if (!editingPackage) {
      // Swap default image if the user hasn't picked a custom image yet
      const isDefaultImg =
        !imageUrl || Object.values(CATEGORY_DEFAULT_IMAGES).includes(imageUrl);
      if (!imagePublicId && isDefaultImg) {
        setImageUrl(CATEGORY_DEFAULT_IMAGES[nextTier]);
      }

      // Swap starter inclusions only if user hasn't customized them yet
      if (!amenitiesTouched) {
        setAmenities([...nextConfig.defaultAmenities]);
      }

      // Clear category-specific helper when switching away
      if (nextTier !== "halal-tours") {
        setDestination("");
      }
      if (nextTier !== "hajj") {
        setHajjStandard("");
      }
    }
  }

  function applyDestination(dest: string) {
    setDestination(dest);
    const cleaned = dest.trim();
    if (!cleaned) return;
    if (!editingPackage || !nights || nights.startsWith("Umrah +")) {
      setNights(`Umrah + ${cleaned}`);
    }
    if (!editingPackage || !hotel || hotel.startsWith("Hotels in Makkah, Madinah")) {
      setHotel(`Hotels in Makkah, Madinah & ${cleaned}`);
    }
  }

  function applyHajjStandard(standard: string) {
    setHajjStandard(standard);
    if (standard === "VIP Executive") {
      setHotel("VIP Executive Hotels in Makkah & Madinah");
    } else {
      setHotel(`${standard} Hotels In Makkah & Madinah`);
    }
  }

  function addAmenity(value?: string) {
    const cleaned = (value ?? amenityDraft).trim();
    if (!cleaned) return;
    if (amenities.some((item) => item.toLowerCase() === cleaned.toLowerCase())) {
      setAmenityDraft("");
      return;
    }
    if (amenities.length >= 20) {
      setError("You can add up to 20 included items per package.");
      return;
    }
    setAmenities((prev) => [...prev, cleaned]);
    setAmenitiesTouched(true);
    setAmenityDraft("");
  }

  function removeAmenity(index: number) {
    setAmenities((prev) => prev.filter((_, i) => i !== index));
    setAmenitiesTouched(true);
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
        setError(data?.error || "Photo upload failed. Please try again.");
        return;
      }

      setImageUrl(data.url);
      setImagePublicId(data.publicId || "");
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

    if (!nights.trim() || !hotel.trim() || !price.trim()) {
      setError(
        `Please fill in ${config.titleLabel.toLowerCase()}, ${config.hotelLabel.toLowerCase()}, and price.`
      );
      return;
    }
    if (amenities.length === 0) {
      setError(`Add at least one item under ${config.amenitiesLabel}.`);
      return;
    }
    if (!isSafeImageUrl(imageUrl)) {
      setError("Please upload a photo or enter a valid image link (https:// or /path).");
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
        sortOrder: Number.isFinite(sortOrder)
          ? Math.max(0, Math.min(9999, Math.trunc(sortOrder)))
          : 0,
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

  const previewTitle = nights.trim() || config.titlePlaceholder.replace(/^e\.g\.\s*/i, "");
  const previewHotel = hotel.trim() || config.hotelPlaceholder.replace(/^e\.g\.\s*/i, "");
  const previewPrice = price.trim() || config.pricePlaceholder.replace(/^e\.g\.\s*/i, "");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100%-1rem)] sm:w-[calc(100%-2rem)] sm:max-w-3xl lg:max-w-5xl xl:max-w-6xl max-h-[92vh] p-0 gap-0 overflow-hidden flex flex-col border-[#c9a24d]/30 rounded-2xl [&_[data-slot=dialog-close]]:text-white/80 [&_[data-slot=dialog-close]]:hover:text-white">
        {/* Sticky Header */}
        <DialogHeader className="px-5 sm:px-6 pt-5 pb-4 bg-[#0f2f24] text-white shrink-0 text-left">
          <DialogTitle className="text-lg sm:text-xl font-semibold text-white">
            {editingPackage ? `Edit ${TIER_LABELS[tier]}` : "Add New Package"}
          </DialogTitle>
          <DialogDescription className="text-white/75 text-xs sm:text-sm">
            {config.description}
          </DialogDescription>
        </DialogHeader>

        {/* Scrollable Form Body */}
        <form
          id="package-form"
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto bg-white"
        >
          <div className="p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left: Form Controls */}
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

              {/* Category Selector */}
              <div className="space-y-2">
                <Label className="text-[#0f2f24] font-semibold text-sm">
                  Category
                </Label>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {PACKAGE_TIERS.map((value) => {
                    const selected = tier === value;
                    return (
                      <button
                        key={value}
                        type="button"
                        onClick={() => handleCategoryChange(value)}
                        className={`px-3 py-2.5 rounded-xl border text-xs font-semibold transition text-center ${
                          selected
                            ? "bg-[#0f2f24] text-white border-[#0f2f24] shadow-sm"
                            : "bg-[#f6f9f7] text-[#0f2f24]/80 border-[#0f2f24]/15 hover:border-[#0f2f24]/40"
                        }`}
                      >
                        {CATEGORY_FORM_CONFIG[value].shortLabel}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Category-Specific Extra Helper (Halal Tours destination OR Hajj tier) */}
              {config.extraHelper?.type === "destination" && (
                <div className="space-y-2 rounded-xl bg-[#f6f9f7] border border-[#0f2f24]/10 p-4">
                  <Label htmlFor="pkg-destination" className="text-[#0f2f24] font-semibold text-sm">
                    {config.extraHelper.label}
                  </Label>
                  <Input
                    id="pkg-destination"
                    placeholder={config.extraHelper.placeholder}
                    value={destination}
                    onChange={(e) => applyDestination(e.target.value)}
                    className="bg-white h-10"
                  />
                  <div className="flex flex-wrap gap-1.5">
                    {config.extraHelper.suggestions.map((city) => (
                      <button
                        key={city}
                        type="button"
                        onClick={() => applyDestination(city)}
                        className={`text-xs px-2.5 py-1 rounded-md border transition ${
                          destination.toLowerCase() === city.toLowerCase()
                            ? "bg-[#0f2f24] text-white border-[#0f2f24]"
                            : "bg-white border-[#0f2f24]/15 text-[#0f2f24]/80 hover:border-[#0f2f24]/40"
                        }`}
                      >
                        {city}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {config.extraHelper?.type === "tier" && (
                <div className="space-y-2 rounded-xl bg-[#f6f9f7] border border-[#0f2f24]/10 p-4">
                  <Label className="text-[#0f2f24] font-semibold text-sm">
                    {config.extraHelper.label}
                  </Label>
                  <div className="flex flex-wrap gap-2">
                    {config.extraHelper.suggestions.map((std) => (
                      <button
                        key={std}
                        type="button"
                        onClick={() => applyHajjStandard(std)}
                        className={`text-xs font-medium px-3 py-1.5 rounded-lg border transition ${
                          hajjStandard.toLowerCase() === std.toLowerCase()
                            ? "bg-[#0f2f24] text-white border-[#0f2f24]"
                            : "bg-white border-[#0f2f24]/15 text-[#0f2f24]/80 hover:border-[#0f2f24]/40"
                        }`}
                      >
                        {std}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Title / Duration + Price */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="pkg-nights" className="text-[#0f2f24] font-semibold text-sm">
                    {config.titleLabel}
                  </Label>
                  <Input
                    id="pkg-nights"
                    placeholder={config.titlePlaceholder}
                    value={nights}
                    onChange={(e) => setNights(e.target.value)}
                    className="h-10"
                    required
                  />
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {config.titleSuggestions.map((option) => (
                      <button
                        key={option}
                        type="button"
                        onClick={() => {
                          setNights(option);
                          if (tier === "halal-tours") {
                            const match = option.match(/\+\s*(.+)$/);
                            if (match) {
                              setDestination(match[1].trim());
                              if (!editingPackage || !hotel || hotel.startsWith("Hotels in Makkah, Madinah")) {
                                setHotel(`Hotels in Makkah, Madinah & ${match[1].trim()}`);
                              }
                            }
                          }
                        }}
                        className={`text-[11px] px-2 py-0.5 rounded-md border transition ${
                          nights.trim().toLowerCase() === option.toLowerCase()
                            ? "bg-[#0f2f24] text-white border-[#0f2f24]"
                            : "border-[#0f2f24]/15 text-[#0f2f24]/70 hover:bg-[#0f2f24]/5"
                        }`}
                      >
                        {option}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="pkg-price" className="text-[#0f2f24] font-semibold text-sm">
                      {config.priceLabel}
                    </Label>
                    <Input
                      id="pkg-price"
                      placeholder={config.pricePlaceholder}
                      value={price}
                      onChange={(e) => setPrice(e.target.value)}
                      className="h-10"
                      required
                    />
                  </div>
                </div>
              </div>

              {/* Hotel / Accommodation */}
              <div className="space-y-1.5">
                <Label htmlFor="pkg-hotel" className="text-[#0f2f24] font-semibold text-sm">
                  {config.hotelLabel}
                </Label>
                <Input
                  id="pkg-hotel"
                  placeholder={config.hotelPlaceholder}
                  value={hotel}
                  onChange={(e) => setHotel(e.target.value)}
                  className="h-10"
                  required
                />
                <p className="text-xs text-muted-foreground">{config.hotelHint}</p>
                {config.hotelSuggestions && config.hotelSuggestions.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {config.hotelSuggestions.map((suggestion) => (
                      <button
                        key={suggestion}
                        type="button"
                        onClick={() => setHotel(suggestion)}
                        className="text-[11px] px-2.5 py-1 rounded-md border border-[#0f2f24]/15 text-[#0f2f24]/75 hover:bg-[#0f2f24]/5 transition"
                      >
                        {suggestion}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Package Photo */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Label className="text-[#0f2f24] font-semibold text-sm">Package Photo</Label>
                  {!uploadsEnabled && (
                    <span className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md">
                      Direct upload unavailable — use image link
                    </span>
                  )}
                </div>

                <div
                  onDragOver={(e) => {
                    if (!uploadsEnabled) return;
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={(e) => {
                    if (!uploadsEnabled) return;
                    e.preventDefault();
                    setIsDragging(false);
                    const dropped = e.dataTransfer.files?.[0] ?? null;
                    void handleFileUpload(dropped);
                  }}
                  className={`rounded-xl border-2 border-dashed p-3.5 sm:p-4 transition ${
                    isDragging
                      ? "border-[#c9a24d] bg-[#c9a24d]/10"
                      : "border-[#0f2f24]/20 bg-[#f6f9f7]"
                  }`}
                >
                  <div className="flex flex-col sm:flex-row gap-3.5 items-center">
                    <div className="relative h-28 w-full sm:w-36 shrink-0 rounded-lg overflow-hidden bg-[#0f2f24]/10 border border-[#0f2f24]/10 flex items-center justify-center">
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
                          disabled={uploading || !uploadsEnabled}
                          onClick={() => fileInputRef.current?.click()}
                          className="border-[#0f2f24]/25 text-[#0f2f24] hover:bg-[#0f2f24] hover:text-white h-9"
                        >
                          <UploadCloud className="w-4 h-4 mr-2" />
                          {uploading ? "Uploading..." : "Upload Photo"}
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
                            className="text-red-600 hover:text-red-700 hover:bg-red-50 h-9"
                          >
                            <Trash2 className="w-4 h-4 mr-1" />
                            Remove
                          </Button>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        JPG, PNG, or WEBP (max 4 MB). Drag &amp; drop supported.
                      </p>
                      <Input
                        placeholder="Or paste an image link (e.g. https://... or /4.jpg)"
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

              {/* Included Services / Amenities */}
              <div className="space-y-2">
                <Label className="text-[#0f2f24] font-semibold text-sm">
                  {config.amenitiesLabel}
                </Label>
                <div className="flex gap-2">
                  <Input
                    placeholder={config.amenitiesPlaceholder}
                    value={amenityDraft}
                    onChange={(e) => setAmenityDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addAmenity();
                      }
                    }}
                    className="h-10"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => addAmenity()}
                    className="shrink-0 h-10 border-[#0f2f24]/25 text-[#0f2f24]"
                  >
                    <Plus className="w-4 h-4 sm:mr-1" />
                    <span className="hidden sm:inline">Add</span>
                  </Button>
                </div>

                {/* Category-specific quick presets */}
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {config.suggestedAmenities
                    .filter(
                      (preset) =>
                        !amenities.some((a) => a.toLowerCase() === preset.toLowerCase())
                    )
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
                        className="inline-flex items-center gap-1.5 text-xs font-medium bg-[#0f2f24] text-white px-2.5 py-1.5 rounded-lg"
                      >
                        <span>{item}</span>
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

              {/* Display Options */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                <div className="flex items-center justify-between rounded-xl border border-border px-3.5 py-3">
                  <div className="pr-2">
                    <p className="text-sm font-medium text-[#0f2f24]">Published</p>
                    <p className="text-[11px] text-muted-foreground">Show on site</p>
                  </div>
                  <Switch checked={isActive} onCheckedChange={setIsActive} />
                </div>

                <div className="flex items-center justify-between rounded-xl border border-border px-3.5 py-3">
                  <div className="pr-2">
                    <p className="text-sm font-medium text-[#0f2f24]">Featured</p>
                    <p className="text-[11px] text-muted-foreground">Pin highlight</p>
                  </div>
                  <Switch checked={featured} onCheckedChange={setFeatured} />
                </div>

                <div className="flex items-center justify-between gap-3 rounded-xl border border-border px-3.5 py-2.5">
                  <div>
                    <Label htmlFor="pkg-sort" className="text-sm font-medium text-[#0f2f24]">
                      Order
                    </Label>
                    <p className="text-[11px] text-muted-foreground">0 = first</p>
                  </div>
                  <Input
                    id="pkg-sort"
                    type="number"
                    min={0}
                    max={9999}
                    value={sortOrder}
                    onChange={(e) => setSortOrder(Number(e.target.value) || 0)}
                    className="w-20 h-9 text-center tabular-nums"
                  />
                </div>
              </div>
            </div>

            {/* Right: Live Website Card Preview (desktop) */}
            <div className="hidden lg:block lg:col-span-4">
              <div className="sticky top-6 space-y-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Live Preview
                </p>
                <div className="rounded-2xl border border-border bg-white overflow-hidden shadow-md">
                  <div className="relative aspect-[16/10] bg-[#0f2f24]/10 overflow-hidden">
                    {imageUrl && isSafeImageUrl(imageUrl) ? (
                      <img
                        src={imageUrl}
                        alt={previewHotel}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                        <ImagePlus className="w-8 h-8" />
                      </div>
                    )}
                    <div className="absolute top-3 left-3 flex items-center gap-1.5">
                      <span className="text-[11px] font-semibold bg-[#0f2f24]/90 text-white px-2.5 py-1 rounded-md">
                        {TIER_LABELS[tier]}
                      </span>
                      {featured && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold bg-[#c9a24d] text-[#0f2f24] px-2 py-1 rounded-md">
                          <Star className="w-3 h-3 fill-current" />
                          Featured
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="p-4 space-y-3">
                    <div>
                      <h4 className="text-lg font-semibold text-[#0f2f24] leading-snug">
                        {previewTitle}
                      </h4>
                      <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">
                        {previewHotel}
                      </p>
                    </div>
                    <ul className="space-y-1.5 text-xs text-[#0f2f24]/80">
                      {(amenities.length > 0 ? amenities : config.defaultAmenities)
                        .slice(0, 5)
                        .map((item, idx) => (
                          <li key={idx} className="flex items-start gap-1.5">
                            <Check className="w-3.5 h-3.5 text-[#c9a24d] shrink-0 mt-0.5" />
                            <span className="line-clamp-1">{item}</span>
                          </li>
                        ))}
                    </ul>
                    <div className="pt-3 border-t border-border flex items-baseline justify-between gap-2">
                      <div>
                        <p className="text-[11px] text-muted-foreground">Starting from</p>
                        <p className="text-xl font-bold text-[#0f2f24] tabular-nums">
                          {previewPrice}
                        </p>
                      </div>
                      <span className="text-xs font-semibold bg-[#c9a24d] text-[#0f2f24] px-3 py-1.5 rounded-lg">
                        Enquire Now
                      </span>
                    </div>
                  </div>
                </div>
                <p className="text-[11px] text-muted-foreground text-center">
                  {isActive
                    ? "This package will be visible on your website."
                    : "Saved as hidden — visitors won't see it yet."}
                </p>
              </div>
            </div>
          </div>
        </form>

        {/* Sticky Footer */}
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
            form="package-form"
            disabled={saving || uploading}
            className="bg-[#0f2f24] hover:bg-[#194637] text-white px-6 h-10 w-full sm:w-auto"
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
        </div>
      </DialogContent>
    </Dialog>
  );
}
