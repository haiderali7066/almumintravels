"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
import { Label } from "@/components/ui/label";
import {
  AlertCircle,
  BookOpen,
  Check,
  ExternalLink,
  Eye,
  EyeOff,
  Globe,
  Image as ImageIcon,
  KeyRound,
  LayoutGrid,
  List,
  Loader2,
  Lock,
  LogOut,
  Package,
  Pencil,
  Plane,
  Plus,
  Search,
  Settings,
  Sparkles,
  Star,
  Trash2,
  X,
} from "lucide-react";
import {
  CATEGORY_FORM_CONFIG,
  PACKAGE_TIERS,
  TIER_LABELS,
  isSafeImageUrl,
  type PackageTier,
  type TravelPackageDTO,
} from "@/lib/package-constants";
import { useSiteSettings } from "@/components/site-settings-provider";
import { BlogsManager } from "./blogs-manager";
import { PackageFormDialog } from "./package-form-dialog";
import { SecurityDialog } from "./security-dialog";
import { SiteSettingsPanel } from "./site-settings-panel";

interface AdminUserInfo {
  email: string;
  name: string;
  role: "admin";
  source: "env" | "db";
}

interface AdminStatus {
  authenticated: boolean;
  user: AdminUserInfo | null;
  envAuthConfigured: boolean;
  mongoConfigured: boolean;
  dbConnected: boolean;
  cloudinaryConfigured: boolean;
  hasDbAdmin: boolean;
  setupRequired: boolean;
}

const DEFAULT_STATUS: AdminStatus = {
  authenticated: false,
  user: null,
  envAuthConfigured: false,
  mongoConfigured: false,
  dbConnected: false,
  cloudinaryConfigured: false,
  hasDbAdmin: false,
  setupRequired: false,
};

type QuickFilter = "all" | "published" | "umrah" | "hajj-halal" | PackageTier;

export function AdminDashboard() {
  // Keep bearer token strictly in React memory (never localStorage/sessionStorage)
  const tokenRef = useRef<string | null>(null);

  const { settings } = useSiteSettings();
  const logoSrc = isSafeImageUrl(settings.logoUrl) ? settings.logoUrl : "/logo.jpeg";

  const [status, setStatus] = useState<AdminStatus>(DEFAULT_STATUS);
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [activeSection, setActiveSection] = useState<"packages" | "blogs" | "settings">(
    "packages"
  );

  const [packages, setPackages] = useState<TravelPackageDTO[]>([]);
  const [loadingPackages, setLoadingPackages] = useState(false);

  const [activeFilter, setActiveFilter] = useState<QuickFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");

  // Auth form state
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [authError, setAuthError] = useState("");

  // Notice banner
  const [notice, setNotice] = useState<{ type: "ok" | "error"; text: string } | null>(null);

  // Dialog states
  const [formOpen, setFormOpen] = useState(false);
  const [defaultFormTier, setDefaultFormTier] = useState<PackageTier>("5-star");
  const [editingPackage, setEditingPackage] = useState<TravelPackageDTO | null>(null);
  const [securityOpen, setSecurityOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<TravelPackageDTO | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [seeding, setSeeding] = useState(false);

  const authHeaders = useCallback((): Record<string, string> => {
    const token = tokenRef.current;
    return token ? { Authorization: `Bearer ${token}` } : {};
  }, []);

  const fetchStatus = useCallback(async () => {
    setLoadingStatus(true);
    try {
      const res = await fetch("/api/admin/status", {
        cache: "no-store",
        headers: authHeaders(),
        credentials: "include",
      });
      if (res.ok) {
        const data = (await res.json()) as AdminStatus;
        setStatus(data);
        return data;
      }
    } catch {
      // Keep default status on network error
    } finally {
      setLoadingStatus(false);
    }
    return DEFAULT_STATUS;
  }, [authHeaders]);

  const fetchPackages = useCallback(async () => {
    setLoadingPackages(true);
    try {
      const res = await fetch("/api/packages?all=true", {
        cache: "no-store",
        headers: authHeaders(),
        credentials: "include",
      });
      const data = await res.json();
      if (res.ok && Array.isArray(data.packages)) {
        setPackages(data.packages);
      }
    } catch {
      setNotice({ type: "error", text: "Could not load packages right now." });
    } finally {
      setLoadingPackages(false);
    }
  }, [authHeaders]);

  useEffect(() => {
    void (async () => {
      const next = await fetchStatus();
      if (next.authenticated && next.dbConnected) {
        await fetchPackages();
      }
    })();
  }, [fetchStatus, fetchPackages]);

  const flashNotice = useCallback((type: "ok" | "error", text: string) => {
    setNotice({ type, text });
    setTimeout(() => {
      setNotice((curr) => (curr?.text === text ? null : curr));
    }, 4500);
  }, []);

  function openCreateDialog() {
    const nextTier: PackageTier = PACKAGE_TIERS.includes(activeFilter as PackageTier)
      ? (activeFilter as PackageTier)
      : "5-star";
    setDefaultFormTier(nextTier);
    setEditingPackage(null);
    setFormOpen(true);
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setAuthError("");
    setAuthSubmitting(true);

    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "XMLHttpRequest",
        },
        credentials: "include",
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data?.error || "Sign-in failed.");
        return;
      }

      tokenRef.current = data.token || null;
      setPassword("");
      const updated = await fetchStatus();
      if (updated.dbConnected) {
        await fetchPackages();
      }
    } catch {
      setAuthError("Network error while signing in.");
    } finally {
      setAuthSubmitting(false);
    }
  }

  async function handleInitialSetup(e: React.FormEvent) {
    e.preventDefault();
    setAuthError("");

    if (password.length < 8) {
      setAuthError("Password must be at least 8 characters long.");
      return;
    }
    if (password !== confirmPassword) {
      setAuthError("Passwords do not match.");
      return;
    }

    setAuthSubmitting(true);
    try {
      const res = await fetch("/api/admin/setup", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "XMLHttpRequest",
        },
        credentials: "include",
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          password,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data?.error || "Setup failed.");
        return;
      }

      tokenRef.current = data.token || null;
      setPassword("");
      setConfirmPassword("");
      const updated = await fetchStatus();
      if (updated.dbConnected) {
        await fetchPackages();
      }
      flashNotice("ok", "Admin account created. Welcome to the dashboard.");
    } catch {
      setAuthError("Network error while creating admin account.");
    } finally {
      setAuthSubmitting(false);
    }
  }

  async function handleLogout() {
    try {
      await fetch("/api/admin/logout", {
        method: "POST",
        headers: {
          "X-Requested-With": "XMLHttpRequest",
          ...authHeaders(),
        },
        credentials: "include",
      });
    } finally {
      tokenRef.current = null;
      setPackages([]);
      setNotice(null);
      await fetchStatus();
    }
  }

  async function handleSeedDefaults() {
    setSeeding(true);
    try {
      const res = await fetch("/api/admin/seed", {
        method: "POST",
        headers: {
          "X-Requested-With": "XMLHttpRequest",
          ...authHeaders(),
        },
        credentials: "include",
      });
      const data = await res.json();
      if (!res.ok) {
        flashNotice("error", data?.error || "Could not import default packages.");
        return;
      }
      flashNotice("ok", data?.message || "Default packages imported.");
      await fetchPackages();
    } catch {
      flashNotice("error", "Network error while importing default packages.");
    } finally {
      setSeeding(false);
    }
  }

  async function handleToggleActive(pkg: TravelPackageDTO) {
    try {
      const res = await fetch(`/api/packages/${pkg._id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "XMLHttpRequest",
          ...authHeaders(),
        },
        credentials: "include",
        body: JSON.stringify({
          tier: pkg.tier,
          nights: pkg.nights,
          hotel: pkg.hotel,
          price: pkg.price,
          amenities: pkg.amenities,
          imageUrl: pkg.imageUrl,
          imagePublicId: pkg.imagePublicId ?? "",
          isActive: !pkg.isActive,
          featured: pkg.featured,
          sortOrder: pkg.sortOrder ?? 0,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        flashNotice("error", data?.error || "Could not update visibility.");
        return;
      }
      setPackages((prev) =>
        prev.map((item) => (item._id === pkg._id ? data.package : item))
      );
      flashNotice(
        "ok",
        data.package.isActive
          ? `"${pkg.nights}" is now published.`
          : `"${pkg.nights}" is now hidden.`
      );
    } catch {
      flashNotice("error", "Network error while updating package.");
    }
  }

  async function handleDeleteConfirm() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/packages/${deleteTarget._id}`, {
        method: "DELETE",
        headers: {
          "X-Requested-With": "XMLHttpRequest",
          ...authHeaders(),
        },
        credentials: "include",
      });
      const data = await res.json();
      if (!res.ok) {
        flashNotice("error", data?.error || "Could not delete package.");
        return;
      }
      setPackages((prev) => prev.filter((item) => item._id !== deleteTarget._id));
      flashNotice("ok", `Deleted "${deleteTarget.nights}".`);
      setDeleteTarget(null);
    } catch {
      flashNotice("error", "Network error while deleting package.");
    } finally {
      setDeleting(false);
    }
  }

  const filteredPackages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return packages.filter((pkg) => {
      if (activeFilter === "published" && !pkg.isActive) return false;
      if (
        activeFilter === "umrah" &&
        pkg.tier !== "5-star" &&
        pkg.tier !== "4-star" &&
        pkg.tier !== "3-star"
      ) {
        return false;
      }
      if (
        activeFilter === "hajj-halal" &&
        pkg.tier !== "hajj" &&
        pkg.tier !== "halal-tours"
      ) {
        return false;
      }
      if (
        PACKAGE_TIERS.includes(activeFilter as PackageTier) &&
        pkg.tier !== activeFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        pkg.nights.toLowerCase().includes(q) ||
        pkg.hotel.toLowerCase().includes(q) ||
        pkg.price.toLowerCase().includes(q) ||
        TIER_LABELS[pkg.tier].toLowerCase().includes(q)
      );
    });
  }, [packages, activeFilter, searchQuery]);

  const counts = useMemo(() => {
    return {
      total: packages.length,
      active: packages.filter((p) => p.isActive).length,
      umrah: packages.filter(
        (p) => p.tier === "5-star" || p.tier === "4-star" || p.tier === "3-star"
      ).length,
      hajjAndHalal: packages.filter(
        (p) => p.tier === "hajj" || p.tier === "halal-tours"
      ).length,
    };
  }, [packages]);

  if (loadingStatus) {
    return (
      <div className="min-h-screen bg-[#0f2f24] flex items-center justify-center p-4">
        <div className="flex items-center gap-3 text-white/90">
          <Loader2 className="w-5 h-5 animate-spin text-[#c9a24d]" />
          <span className="text-sm font-medium">Loading admin panel...</span>
        </div>
      </div>
    );
  }

  // Unauthenticated view: Setup or Sign In
  if (!status.authenticated) {
    const needsSetupBanner = !status.envAuthConfigured && !status.dbConnected;

    return (
      <div className="min-h-screen bg-gradient-to-br from-[#0f2f24] via-[#133b2d] to-[#0a2119] flex flex-col justify-between px-4 py-6 sm:px-6 sm:py-8">
        <header className="max-w-6xl w-full mx-auto flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <img
              src={logoSrc}
              alt={settings.siteName}
              className="h-9 w-9 sm:h-10 sm:w-10 rounded-lg object-cover border border-[#c9a24d]/40 shrink-0 bg-white"
            />
            <div className="min-w-0">
              <p className="text-white font-semibold leading-tight text-sm sm:text-base truncate">
                {settings.siteName}
              </p>
              <p className="text-[11px] sm:text-xs text-[#c9a24d]">Admin Panel</p>
            </div>
          </Link>
          <Link
            href="/"
            className="text-xs sm:text-sm text-white/80 hover:text-[#c9a24d] inline-flex items-center gap-1.5 transition shrink-0 px-3 py-1.5 rounded-lg border border-white/15 hover:border-[#c9a24d]/40"
          >
            <span className="hidden sm:inline">Back to Website</span>
            <span className="sm:hidden">Website</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        </header>

        <div className="w-full max-w-md mx-auto my-8 sm:my-10">
          <div className="bg-white rounded-2xl shadow-2xl overflow-hidden border border-[#c9a24d]/25">
            <div className="px-5 sm:px-7 pt-6 sm:pt-7 pb-5 border-b border-border bg-[#f6f9f7]">
              <div className="w-11 h-11 rounded-xl bg-[#0f2f24] flex items-center justify-center mb-4">
                <Lock className="w-5 h-5 text-[#c9a24d]" />
              </div>
              <h1 className="text-xl sm:text-2xl font-semibold text-[#0f2f24]">
                {status.setupRequired ? "Create Admin Account" : "Admin Sign In"}
              </h1>
              <p className="text-sm text-muted-foreground mt-1">
                {status.setupRequired
                  ? "Set up your admin email and password to start managing travel packages."
                  : "Sign in to add, edit, and publish Umrah, Hajj, and Halal tour packages."}
              </p>
            </div>

            <form
              onSubmit={status.setupRequired ? handleInitialSetup : handleLogin}
              className="p-5 sm:p-7 space-y-4"
            >
              {needsSetupBanner && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900 flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
                  <p className="leading-relaxed">
                    Database setup is not complete yet. Please connect your database in
                    your hosting settings to enable sign-in and package management.
                  </p>
                </div>
              )}

              {authError && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                >
                  {authError}
                </div>
              )}

              {status.setupRequired && (
                <div className="space-y-1.5">
                  <Label htmlFor="admin-name" className="text-[#0f2f24]">
                    Full Name
                  </Label>
                  <Input
                    id="admin-name"
                    placeholder="e.g. Tariq Mahmood"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="h-11"
                    required
                  />
                </div>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="admin-email" className="text-[#0f2f24]">
                  Email Address
                </Label>
                <Input
                  id="admin-email"
                  type="email"
                  autoComplete="email"
                  placeholder="admin@almumintravels.co.uk"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-11"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="admin-password" className="text-[#0f2f24]">
                  Password
                </Label>
                <div className="relative">
                  <Input
                    id="admin-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete={status.setupRequired ? "new-password" : "current-password"}
                    placeholder={status.setupRequired ? "Minimum 8 characters" : "Enter password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pr-10 h-11"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-[#0f2f24] p-1"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {status.setupRequired && (
                <div className="space-y-1.5">
                  <Label htmlFor="admin-confirm" className="text-[#0f2f24]">
                    Confirm Password
                  </Label>
                  <Input
                    id="admin-confirm"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="Re-enter password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="h-11"
                    required
                  />
                </div>
              )}

              <Button
                type="submit"
                disabled={authSubmitting || needsSetupBanner}
                className="w-full h-11 bg-[#c9a24d] hover:bg-[#b8923f] text-[#0f2f24] font-semibold mt-2"
              >
                {authSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    {status.setupRequired ? "Creating Account..." : "Signing In..."}
                  </>
                ) : status.setupRequired ? (
                  "Create Admin Account"
                ) : (
                  "Sign In"
                )}
              </Button>
            </form>
          </div>
        </div>

        <p className="text-center text-xs text-white/50">
          Al Mumin Travels UK &middot; Admin Access
        </p>
      </div>
    );
  }

  // Authenticated Dashboard
  const summaryCards: Array<{
    key: QuickFilter;
    label: string;
    value: number;
    accent: string;
    icon: React.ReactNode;
  }> = [
    {
      key: "all",
      label: "All Packages",
      value: counts.total,
      accent: "text-[#0f2f24]",
      icon: <Package className="w-4 h-4 text-[#0f2f24]" />,
    },
    {
      key: "published",
      label: "Published",
      value: counts.active,
      accent: "text-emerald-700",
      icon: <Globe className="w-4 h-4 text-emerald-700" />,
    },
    {
      key: "umrah",
      label: "Umrah",
      value: counts.umrah,
      accent: "text-[#0f2f24]",
      icon: <Star className="w-4 h-4 text-[#c9a24d]" />,
    },
    {
      key: "hajj-halal",
      label: "Hajj & Tours",
      value: counts.hajjAndHalal,
      accent: "text-[#0f2f24]",
      icon: <Plane className="w-4 h-4 text-[#0f2f24]" />,
    },
  ];

  return (
    <div className="min-h-screen bg-[#f4f7f5] overflow-x-hidden">
      {/* Top Bar */}
      <header className="bg-[#0f2f24] text-white border-b border-[#c9a24d]/25 sticky top-0 z-30 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <img
              src={logoSrc}
              alt={settings.siteName}
              className="h-9 w-9 rounded-lg object-cover border border-[#c9a24d]/40 shrink-0 bg-white"
            />
            <div className="min-w-0">
              <p className="font-semibold text-white leading-tight text-sm sm:text-base truncate">
                {settings.siteName}
              </p>
              <p className="text-[11px] sm:text-xs text-[#c9a24d] truncate">
                Admin Panel
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setSecurityOpen(true)}
              className="text-white/85 hover:text-white hover:bg-white/10 h-9 px-2.5 sm:px-3"
              aria-label="Account and password settings"
            >
              <KeyRound className="w-4 h-4 sm:mr-1.5 text-[#c9a24d]" />
              <span className="hidden sm:inline">Account</span>
            </Button>
            <Link href="/" target="_blank" rel="noopener noreferrer">
              <Button
                variant="ghost"
                size="sm"
                className="text-white/85 hover:text-white hover:bg-white/10 h-9 px-2.5 sm:px-3"
                aria-label="View public website"
              >
                <ExternalLink className="w-4 h-4 sm:mr-1.5" />
                <span className="hidden sm:inline">View Site</span>
              </Button>
            </Link>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void handleLogout()}
              className="border-white/25 bg-transparent text-white hover:bg-white/10 hover:text-white h-9 px-2.5 sm:px-3"
              aria-label="Sign out"
            >
              <LogOut className="w-4 h-4 sm:mr-1.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-5 sm:space-y-6">
        {/* Section Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden border-b border-border">
          {(
            [
              { key: "packages", label: "Packages", icon: Package },
              { key: "blogs", label: "Blogs", icon: BookOpen },
              { key: "settings", label: "Site Settings", icon: Settings },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeSection === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveSection(tab.key)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-t-xl border-b-2 transition whitespace-nowrap shrink-0 ${
                  active
                    ? "border-[#0f2f24] text-[#0f2f24] bg-white"
                    : "border-transparent text-[#0f2f24]/60 hover:text-[#0f2f24] hover:bg-white/60"
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Friendly notice only if database isn't reachable */}
        {!status.dbConnected && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 text-sm text-amber-900">
              <AlertCircle className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
              <div>
                <p className="font-semibold">Database temporarily unavailable</p>
                <p className="text-xs text-amber-800 mt-0.5">
                  Please check your hosting settings to connect the database before
                  adding or editing content.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Toast-like inline feedback */}
        {notice && (
          <div
            role={notice.type === "ok" ? "status" : "alert"}
            className={`rounded-xl px-4 py-3 text-sm border flex items-center justify-between gap-3 ${
              notice.type === "ok"
                ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                : "bg-red-50 border-red-200 text-red-700"
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              {notice.type === "ok" ? (
                <Check className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              <span className="truncate">{notice.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="opacity-60 hover:opacity-100 shrink-0 p-0.5"
              aria-label="Dismiss message"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {activeSection === "blogs" && (
          <BlogsManager
            dbConnected={status.dbConnected}
            uploadsEnabled={status.cloudinaryConfigured}
            authHeaders={authHeaders}
            onNotice={flashNotice}
          />
        )}

        {activeSection === "settings" && (
          <SiteSettingsPanel
            dbConnected={status.dbConnected}
            uploadsEnabled={status.cloudinaryConfigured}
            authHeaders={authHeaders}
            onNotice={flashNotice}
          />
        )}

        {activeSection === "packages" && (
          <div className="space-y-5 sm:space-y-6">
        {/* Heading + Primary Actions */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#0f2f24]/60 truncate">
              Welcome back, {status.user?.name || status.user?.email}
            </p>
            <h1 className="text-2xl sm:text-3xl font-semibold text-[#0f2f24] mt-0.5 tracking-tight">
              Travel Packages
            </h1>
          </div>

          <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
            {status.dbConnected && packages.length === 0 && !loadingPackages && (
              <Button
                variant="outline"
                disabled={seeding}
                onClick={() => void handleSeedDefaults()}
                className="border-[#0f2f24]/25 text-[#0f2f24] hover:bg-[#0f2f24]/5 h-10 w-full sm:w-auto"
              >
                <Sparkles className="w-4 h-4 mr-2 text-[#c9a24d]" />
                {seeding ? "Importing..." : "Load Default Packages"}
              </Button>
            )}
            <Button
              disabled={!status.dbConnected}
              onClick={openCreateDialog}
              className="bg-[#c9a24d] hover:bg-[#b8923f] text-[#0f2f24] font-semibold h-10 px-5 w-full sm:w-auto shadow-sm"
            >
              <Plus className="w-4 h-4 mr-1.5" />
              Add Package
            </Button>
          </div>
        </div>



        {/* Interactive Summary Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {summaryCards.map((card) => {
            const isSelected = activeFilter === card.key;
            return (
              <button
                key={card.key}
                type="button"
                onClick={() => setActiveFilter(card.key)}
                className={`text-left bg-white rounded-xl border p-4 transition hover:border-[#0f2f24]/30 hover:shadow-sm ${
                  isSelected
                    ? "border-[#0f2f24] ring-1 ring-[#0f2f24]/15 shadow-sm"
                    : "border-border"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs text-muted-foreground font-medium truncate">
                    {card.label}
                  </p>
                  <div className="w-7 h-7 rounded-lg bg-[#f4f7f5] flex items-center justify-center shrink-0">
                    {card.icon}
                  </div>
                </div>
                <p className={`text-2xl sm:text-3xl font-semibold mt-2 tabular-nums ${card.accent}`}>
                  {card.value}
                </p>
              </button>
            );
          })}
        </div>

        {/* Filter Tabs, Search & View Toggle */}
        <div className="bg-white rounded-2xl border border-border p-3 sm:p-4 space-y-3 lg:space-y-0 lg:flex lg:items-center lg:justify-between lg:gap-4 shadow-sm">
          {/* Horizontally scrollable on mobile */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0 -mx-1 px-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <button
              type="button"
              onClick={() => setActiveFilter("all")}
              className={`px-3 py-2 rounded-lg text-xs font-medium transition whitespace-nowrap shrink-0 ${
                activeFilter === "all"
                  ? "bg-[#0f2f24] text-white"
                  : "text-[#0f2f24]/75 hover:bg-[#0f2f24]/5"
              }`}
            >
              All ({packages.length})
            </button>
            {PACKAGE_TIERS.map((tier) => {
              const count = packages.filter((p) => p.tier === tier).length;
              return (
                <button
                  key={tier}
                  type="button"
                  onClick={() => setActiveFilter(tier)}
                  className={`px-3 py-2 rounded-lg text-xs font-medium transition whitespace-nowrap shrink-0 ${
                    activeFilter === tier
                      ? "bg-[#0f2f24] text-white"
                      : "text-[#0f2f24]/75 hover:bg-[#0f2f24]/5"
                  }`}
                >
                  {CATEGORY_FORM_CONFIG[tier].shortLabel} ({count})
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 w-full lg:w-auto">
            <div className="relative flex-1 lg:w-64">
              <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <Input
                placeholder="Search title, hotel, price..."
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

            <div className="hidden sm:flex items-center rounded-lg border border-border p-0.5 bg-[#f6f9f7] shrink-0">
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                className={`p-1.5 rounded-md transition ${
                  viewMode === "grid"
                    ? "bg-white text-[#0f2f24] shadow-sm"
                    : "text-muted-foreground hover:text-[#0f2f24]"
                }`}
                aria-label="Grid view"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode("list")}
                className={`p-1.5 rounded-md transition ${
                  viewMode === "list"
                    ? "bg-white text-[#0f2f24] shadow-sm"
                    : "text-muted-foreground hover:text-[#0f2f24]"
                }`}
                aria-label="List view"
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Active filter hint */}
        {(activeFilter === "published" ||
          activeFilter === "umrah" ||
          activeFilter === "hajj-halal" ||
          searchQuery.trim()) && (
          <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground px-1">
            <span>
              Showing <strong className="text-[#0f2f24]">{filteredPackages.length}</strong>{" "}
              {filteredPackages.length === 1 ? "package" : "packages"}
              {activeFilter === "published" && " (published only)"}
              {activeFilter === "umrah" && " (Umrah categories)"}
              {activeFilter === "hajj-halal" && " (Hajj & Halal Tours)"}
            </span>
            <button
              type="button"
              onClick={() => {
                setActiveFilter("all");
                setSearchQuery("");
              }}
              className="text-[#0f2f24] font-medium hover:underline"
            >
              Reset filters
            </button>
          </div>
        )}

        {/* Content */}
        {loadingPackages ? (
          <div className="py-20 flex flex-col items-center justify-center gap-3 text-muted-foreground">
            <Loader2 className="w-6 h-6 animate-spin text-[#0f2f24]" />
            <span className="text-sm">Loading packages...</span>
          </div>
        ) : filteredPackages.length === 0 ? (
          <div className="bg-white rounded-2xl border border-dashed border-[#0f2f24]/20 py-14 sm:py-16 px-6 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-[#f4f7f5] flex items-center justify-center mx-auto text-[#0f2f24]/50">
              <Package className="w-6 h-6" />
            </div>
            <p className="text-lg font-semibold text-[#0f2f24]">
              {!status.dbConnected
                ? "Database unavailable"
                : packages.length === 0
                  ? "No packages yet"
                  : "No matching packages"}
            </p>
            <p className="text-sm text-muted-foreground max-w-md mx-auto">
              {!status.dbConnected
                ? "Packages you create here will appear automatically across the website once the database is connected."
                : packages.length === 0
                  ? "Create your first package or load the existing website packages in one click."
                  : "Try clearing your search or choosing a different category."}
            </p>
            {status.dbConnected && packages.length === 0 && (
              <div className="flex flex-col sm:flex-row justify-center gap-2 pt-2">
                <Button
                  variant="outline"
                  onClick={() => void handleSeedDefaults()}
                  disabled={seeding}
                >
                  <Sparkles className="w-4 h-4 mr-2 text-[#c9a24d]" />
                  Load Default Packages
                </Button>
                <Button
                  onClick={openCreateDialog}
                  className="bg-[#0f2f24] hover:bg-[#194637] text-white"
                >
                  <Plus className="w-4 h-4 mr-1.5" />
                  Add First Package
                </Button>
              </div>
            )}
          </div>
        ) : viewMode === "list" ? (
          /* Desktop/Tablet Compact List View */
          <div className="hidden sm:block bg-white rounded-2xl border border-border overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[#f6f9f7] border-b border-border text-xs text-muted-foreground uppercase tracking-wider">
                  <tr>
                    <th className="text-left px-4 py-3 font-medium">Package</th>
                    <th className="text-left px-4 py-3 font-medium">Category</th>
                    <th className="text-left px-4 py-3 font-medium">Price</th>
                    <th className="text-left px-4 py-3 font-medium">Status</th>
                    <th className="text-right px-4 py-3 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredPackages.map((pkg) => (
                    <tr
                      key={pkg._id}
                      className={`transition hover:bg-[#f6f9f7]/60 ${
                        pkg.isActive ? "" : "opacity-70"
                      }`}
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3 min-w-[220px]">
                          <div className="h-12 w-16 rounded-lg overflow-hidden bg-[#0f2f24]/10 shrink-0">
                            {pkg.imageUrl && isSafeImageUrl(pkg.imageUrl) ? (
                              <img
                                src={pkg.imageUrl}
                                alt={pkg.hotel}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                                <ImageIcon className="w-4 h-4" />
                              </div>
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-[#0f2f24] flex items-center gap-1.5 truncate">
                              <span>{pkg.nights}</span>
                              {pkg.featured && (
                                <Star className="w-3.5 h-3.5 text-[#c9a24d] fill-[#c9a24d] shrink-0" />
                              )}
                            </p>
                            <p className="text-xs text-muted-foreground truncate max-w-xs">
                              {pkg.hotel}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="text-xs font-medium bg-[#0f2f24]/8 text-[#0f2f24] px-2.5 py-1 rounded-md">
                          {TIER_LABELS[pkg.tier]}
                        </span>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap font-semibold text-[#0f2f24] tabular-nums">
                        {pkg.price}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span
                          className={`text-xs font-medium px-2.5 py-1 rounded-md ${
                            pkg.isActive
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : "bg-slate-100 text-slate-600 border border-slate-200"
                          }`}
                        >
                          {pkg.isActive ? "Published" : "Hidden"}
                        </span>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => void handleToggleActive(pkg)}
                            className="h-8 px-2 text-xs text-[#0f2f24]"
                            aria-label={pkg.isActive ? "Hide package" : "Publish package"}
                          >
                            {pkg.isActive ? (
                              <EyeOff className="w-3.5 h-3.5" />
                            ) : (
                              <Eye className="w-3.5 h-3.5" />
                            )}
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setEditingPackage(pkg);
                              setFormOpen(true);
                            }}
                            className="h-8 px-2.5 text-xs border-[#0f2f24]/20 text-[#0f2f24]"
                          >
                            <Pencil className="w-3.5 h-3.5 mr-1" />
                            Edit
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setDeleteTarget(pkg)}
                            className="h-8 px-2 text-red-600 hover:text-red-700 hover:bg-red-50"
                            aria-label={`Delete ${pkg.nights}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : null}

        {/* Responsive Card Grid (always shown on mobile, and when grid view selected on sm+) */}
        {!loadingPackages && filteredPackages.length > 0 && (
          <div
            className={`grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5 ${
              viewMode === "list" ? "sm:hidden" : ""
            }`}
          >
            {filteredPackages.map((pkg) => (
              <div
                key={pkg._id}
                className={`bg-white rounded-2xl border overflow-hidden shadow-sm hover:shadow-md transition flex flex-col ${
                  pkg.isActive ? "border-border" : "border-border opacity-75"
                }`}
              >
                <div className="relative aspect-[16/10] bg-[#0f2f24]/10 overflow-hidden">
                  {pkg.imageUrl && isSafeImageUrl(pkg.imageUrl) ? (
                    <img
                      src={pkg.imageUrl}
                      alt={pkg.hotel}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                      <ImageIcon className="w-8 h-8" />
                    </div>
                  )}

                  <div className="absolute top-3 left-3 flex flex-wrap items-center gap-1.5 max-w-[70%]">
                    <span className="text-[11px] font-semibold bg-[#0f2f24]/90 text-white px-2.5 py-1 rounded-md backdrop-blur-sm">
                      {TIER_LABELS[pkg.tier]}
                    </span>
                    {pkg.featured && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold bg-[#c9a24d] text-[#0f2f24] px-2 py-1 rounded-md">
                        <Star className="w-3 h-3 fill-current" />
                        Featured
                      </span>
                    )}
                  </div>

                  <span
                    className={`absolute top-3 right-3 text-[11px] font-semibold px-2.5 py-1 rounded-md ${
                      pkg.isActive
                        ? "bg-emerald-600 text-white"
                        : "bg-slate-700 text-white"
                    }`}
                  >
                    {pkg.isActive ? "Published" : "Hidden"}
                  </span>
                </div>

                <div className="p-4 sm:p-5 flex-1 flex flex-col">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="text-lg font-semibold text-[#0f2f24] leading-snug">
                        {pkg.nights}
                      </h3>
                      <p className="text-sm text-muted-foreground line-clamp-2 mt-0.5">
                        {pkg.hotel}
                      </p>
                    </div>
                    <p className="text-lg font-bold text-[#0f2f24] shrink-0 tabular-nums">
                      {pkg.price}
                    </p>
                  </div>

                  <ul className="mt-4 space-y-1.5 text-xs text-[#0f2f24]/80 flex-1">
                    {pkg.amenities.slice(0, 4).map((amenity, idx) => (
                      <li key={idx} className="flex items-start gap-1.5">
                        <Check className="w-3.5 h-3.5 text-[#c9a24d] shrink-0 mt-0.5" />
                        <span className="line-clamp-1">{amenity}</span>
                      </li>
                    ))}
                    {pkg.amenities.length > 4 && (
                      <li className="text-muted-foreground pl-5">
                        +{pkg.amenities.length - 4} more included
                      </li>
                    )}
                  </ul>

                  <div className="pt-4 mt-4 border-t border-border flex items-center justify-between gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => void handleToggleActive(pkg)}
                      className="h-9 text-xs text-[#0f2f24] hover:bg-[#0f2f24]/5 px-2.5"
                    >
                      {pkg.isActive ? (
                        <>
                          <EyeOff className="w-3.5 h-3.5 mr-1.5" />
                          Hide
                        </>
                      ) : (
                        <>
                          <Eye className="w-3.5 h-3.5 mr-1.5" />
                          Publish
                        </>
                      )}
                    </Button>

                    <div className="flex items-center gap-1.5">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setEditingPackage(pkg);
                          setFormOpen(true);
                        }}
                        className="h-9 px-3 text-xs border-[#0f2f24]/20 text-[#0f2f24]"
                      >
                        <Pencil className="w-3.5 h-3.5 mr-1.5" />
                        Edit
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setDeleteTarget(pkg)}
                        className="h-9 px-2.5 text-red-600 hover:text-red-700 hover:bg-red-50"
                        aria-label={`Delete ${pkg.nights}`}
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
          </div>
        )}
      </main>

      <PackageFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        editingPackage={editingPackage}
        defaultTier={defaultFormTier}
        uploadsEnabled={status.cloudinaryConfigured}
        authHeaders={authHeaders}
        onSaved={(saved, isEdit) => {
          setPackages((prev) =>
            isEdit
              ? prev.map((item) => (item._id === saved._id ? saved : item))
              : [saved, ...prev]
          );
          flashNotice(
            "ok",
            isEdit
              ? `Updated "${saved.nights}".`
              : `Created "${saved.nights}".`
          );
        }}
      />

      <SecurityDialog
        open={securityOpen}
        onOpenChange={setSecurityOpen}
        status={status}
        authHeaders={authHeaders}
      />

      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent className="w-[calc(100%-1.5rem)] max-w-md rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete package?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes <strong>{deleteTarget?.nights}</strong> from the
              database and deletes its uploaded photo if one is attached.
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
              {deleting ? "Deleting..." : "Delete Package"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
