"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useSiteSettings } from "@/components/site-settings-provider";
import { isSafeImageUrl } from "@/lib/package-constants";
import { DEFAULT_SITE_SETTINGS, type SiteSettingsDTO } from "@/lib/site-settings";
import {
  AlertCircle,
  Check,
  ImagePlus,
  Loader2,
  Mail,
  MapPin,
  Phone,
  Save,
  UploadCloud,
} from "lucide-react";

interface SiteSettingsPanelProps {
  dbConnected: boolean;
  uploadsEnabled: boolean;
  authHeaders: () => Record<string, string>;
  onNotice: (type: "ok" | "error", text: string) => void;
}

export function SiteSettingsPanel({
  dbConnected,
  uploadsEnabled,
  authHeaders,
  onNotice,
}: SiteSettingsPanelProps) {
  const { settings, setSettings } = useSiteSettings();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [form, setForm] = useState<SiteSettingsDTO>(settings);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    void (async () => {
      try {
        const res = await fetch("/api/site-settings", { cache: "no-store" });
        const data = await res.json();
        if (active && res.ok && data?.settings) {
          setForm(data.settings);
          setSettings(data.settings);
        }
      } catch {
        // Keep current defaults
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [setSettings]);

  async function handleLogoUpload(file: File | null) {
    if (!file) return;
    setError("");
    const allowed = ["image/jpeg", "image/png", "image/webp"];
    if (!allowed.includes(file.type)) {
      setError("Please upload a JPG, PNG, or WEBP logo image.");
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setError("Logo image must be 4 MB or less.");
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
        setError(data?.error || "Logo upload failed.");
        return;
      }
      setForm((prev) => ({
        ...prev,
        logoUrl: data.url,
        logoPublicId: data.publicId || "",
      }));
    } catch {
      setError("Network error while uploading logo.");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (!form.siteName.trim()) {
      setError("Please enter a website name.");
      return;
    }
    if (!isSafeImageUrl(form.logoUrl)) {
      setError("Please upload a logo or enter a valid image link.");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/site-settings", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "XMLHttpRequest",
          ...authHeaders(),
        },
        credentials: "include",
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Could not save settings.");
        return;
      }
      setForm(data.settings);
      setSettings(data.settings);
      onNotice("ok", "Site settings saved. Your website has been updated.");
    } catch {
      setError("Network error while saving settings.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="py-16 flex items-center justify-center gap-2 text-muted-foreground">
        <Loader2 className="w-5 h-5 animate-spin text-[#0f2f24]" />
        <span className="text-sm">Loading site settings...</span>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <p className="text-xs font-medium text-[#0f2f24]/60">
          Update your brand and contact details
        </p>
        <h2 className="text-2xl sm:text-3xl font-semibold text-[#0f2f24] mt-0.5 tracking-tight">
          Site Settings
        </h2>
      </div>

      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start"
      >
        <div className="lg:col-span-8 bg-white rounded-2xl border border-border p-5 sm:p-6 shadow-sm space-y-5">
          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Brand Identity */}
          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-[#0f2f24] border-b border-border pb-2">
              Brand Identity
            </h3>

            <div className="space-y-1.5">
              <Label htmlFor="site-name" className="text-[#0f2f24] font-medium">
                Website Name
              </Label>
              <Input
                id="site-name"
                value={form.siteName}
                onChange={(e) => setForm((prev) => ({ ...prev, siteName: e.target.value }))}
                placeholder="Al Mumin Travels"
                className="h-10"
                required
              />
            </div>

            <div className="space-y-2">
              <Label className="text-[#0f2f24] font-medium">Website Logo</Label>
              <div className="rounded-xl border border-dashed border-[#0f2f24]/20 bg-[#f6f9f7] p-4 flex flex-col sm:flex-row items-center gap-4">
                <div className="relative h-20 w-20 rounded-xl overflow-hidden bg-white border border-border flex items-center justify-center shrink-0">
                  {form.logoUrl && isSafeImageUrl(form.logoUrl) ? (
                    <img
                      src={form.logoUrl}
                      alt="Logo preview"
                      className="h-full w-full object-contain p-1"
                    />
                  ) : (
                    <ImagePlus className="w-6 h-6 text-muted-foreground" />
                  )}
                  {uploading && (
                    <div className="absolute inset-0 bg-[#0f2f24]/70 flex items-center justify-center text-white">
                      <Loader2 className="w-5 h-5 animate-spin" />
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
                      onChange={(e) => void handleLogoUpload(e.target.files?.[0] ?? null)}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={uploading || !uploadsEnabled}
                      onClick={() => fileInputRef.current?.click()}
                      className="h-9 border-[#0f2f24]/25 text-[#0f2f24]"
                    >
                      <UploadCloud className="w-4 h-4 mr-1.5" />
                      {uploading ? "Uploading..." : "Upload Logo"}
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          logoUrl: DEFAULT_SITE_SETTINGS.logoUrl,
                          logoPublicId: "",
                        }))
                      }
                      className="h-9 text-xs text-muted-foreground"
                    >
                      Reset Default
                    </Button>
                  </div>
                  <Input
                    placeholder="Or paste logo image link (https://... or /logo.jpeg)"
                    value={form.logoUrl}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        logoUrl: e.target.value,
                        logoPublicId: "",
                      }))
                    }
                    className="h-9 text-xs bg-white"
                  />
                  {!uploadsEnabled && (
                    <p className="text-[11px] text-amber-700">
                      Direct upload unavailable — paste a logo link above.
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Contact Details */}
          <div className="space-y-4 pt-2">
            <h3 className="text-sm font-semibold text-[#0f2f24] border-b border-border pb-2">
              Contact Details
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="site-phone" className="text-[#0f2f24] font-medium">
                  Phone Number
                </Label>
                <Input
                  id="site-phone"
                  value={form.phone}
                  onChange={(e) => setForm((prev) => ({ ...prev, phone: e.target.value }))}
                  placeholder="+44 2033 556230"
                  className="h-10"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="site-whatsapp" className="text-[#0f2f24] font-medium">
                  WhatsApp Number
                </Label>
                <Input
                  id="site-whatsapp"
                  value={form.whatsappNumber}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, whatsappNumber: e.target.value }))
                  }
                  placeholder="442033556230"
                  className="h-10"
                  required
                />
                <p className="text-[11px] text-muted-foreground">
                  Digits only with country code (e.g. 442033556230).
                </p>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="site-email" className="text-[#0f2f24] font-medium">
                Public Email Address
              </Label>
              <Input
                id="site-email"
                type="email"
                value={form.email}
                onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
                placeholder="Info@almumintravels.co.uk"
                className="h-10"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="site-address" className="text-[#0f2f24] font-medium">
                Office Address
              </Label>
              <Input
                id="site-address"
                value={form.address}
                onChange={(e) => setForm((prev) => ({ ...prev, address: e.target.value }))}
                placeholder="9a, 1st Floor, Waterborne Walk, Leighton Buzzard, LU7 1DH"
                className="h-10"
                required
              />
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <Button
              type="submit"
              disabled={saving || uploading || !dbConnected}
              className="bg-[#0f2f24] hover:bg-[#194637] text-white h-10 px-6 w-full sm:w-auto"
            >
              {saving ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4 mr-2" />
                  Save Changes
                </>
              )}
            </Button>
          </div>
        </div>

        {/* Live Header Preview */}
        <div className="lg:col-span-4 space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Website Header Preview
          </p>
          <div className="rounded-2xl overflow-hidden border border-border shadow-sm bg-white">
            <div className="bg-[#0f2f24] text-white/90 px-4 py-2.5 text-[11px] space-y-1">
              <div className="flex items-center gap-1.5 truncate">
                <Phone className="w-3 h-3 text-[#c9a24d] shrink-0" />
                <span className="truncate">{form.phone || "+44 2033 556230"}</span>
              </div>
              <div className="flex items-center gap-1.5 truncate">
                <Mail className="w-3 h-3 text-[#c9a24d] shrink-0" />
                <span className="truncate">{form.email || "Info@almumintravels.co.uk"}</span>
              </div>
            </div>
            <div className="px-4 py-4 flex items-center gap-3">
              <img
                src={isSafeImageUrl(form.logoUrl) ? form.logoUrl : "/logo.jpeg"}
                alt="Preview logo"
                className="h-10 w-10 object-contain rounded shrink-0"
              />
              <p className="font-bold text-[#0f2f24] text-base leading-tight truncate">
                {form.siteName || "Al Mumin Travels"}
              </p>
            </div>
            <div className="px-4 py-3 border-t border-border bg-[#f6f9f7] flex items-start gap-2 text-xs text-[#0f2f24]/75">
              <MapPin className="w-3.5 h-3.5 text-[#c9a24d] mt-0.5 shrink-0" />
              <span>{form.address}</span>
            </div>
          </div>
          <p className="text-xs text-muted-foreground flex items-center gap-1.5">
            <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            Updates appear across the header, footer, and WhatsApp button.
          </p>
        </div>
      </form>
    </div>
  );
}
