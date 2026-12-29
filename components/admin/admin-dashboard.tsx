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
  Check,
  Database,
  ExternalLink,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Loader2,
  Lock,
  LogOut,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
} from "lucide-react";
import {
  PACKAGE_TIERS,
  TIER_LABELS,
  isSafeImageUrl,
  type PackageTier,
  type TravelPackageDTO,
} from "@/lib/package-constants";
import { PackageFormDialog } from "./package-form-dialog";
import { SecurityDialog } from "./security-dialog";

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

export function AdminDashboard() {
  // Keep bearer token strictly in React memory (never localStorage/sessionStorage)
  const tokenRef = useRef<string | null>(null);

  const [status, setStatus] = useState<AdminStatus>(DEFAULT_STATUS);
  const [loadingStatus, setLoadingStatus] = useState(true);

  const [packages, setPackages] = useState<TravelPackageDTO[]>([]);
  const [loadingPackages, setLoadingPackages] = useState(false);

  const [activeFilter, setActiveFilter] = useState<"all" | PackageTier>("all");
  const [searchQuery, setSearchQuery] = useState("");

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
      setNotice({ type: "error", text: "Could not load packages from the server." });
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

  function flashNotice(type: "ok" | "error", text: string) {
    setNotice({ type, text });
    setTimeout(() => {
      setNotice((curr) => (curr?.text === text ? null : curr));
    }, 4500);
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
      flashNotice("ok", "Admin account created securely. Welcome to the dashboard.");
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
          : `"${pkg.nights}" moved to hidden.`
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
      if (activeFilter !== "all" && pkg.tier !== activeFilter) return false;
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
      umrah: packages.filter((p) =>
        p.tier === "5-star" || p.tier === "4-star" || p.tier === "3-star"
      ).length,
      hajjAndHalal: packages.filter(
        (p) => p.tier === "hajj" || p.tier === "halal-tours"
      ).length,
    };
  }, [packages]);

  if (loadingStatus) {
    return (
      <div className="min-h-screen bg-[#0f2f24] flex items-center justify-center p-4">
        <div className="flex items-center gap-3 text-white/85">
          <Loader2 className="w-5 h-5 animate-spin text-[#c9a24d]" />
          <span className="text-sm font-medium">Loading Admin Console...</span>
        </div>
      </div>
    );
  }

  // Unauthenticated view: Setup or Sign In
  if (!status.authenticated) {
    const needsSetupBanner =
      !status.envAuthConfigured && !status.dbConnected;

    return (
      <div className="min-h-screen bg-[#0f2f24] flex flex-col justify-between px-4 py-8">
        <div className="max-w-7xl w-full mx-auto flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3">
            <img
              src="/logo.jpeg"
              alt="Al Mumin Travels"
              className="h-10 w-10 rounded-lg object-cover border border-[#c9a24d]/40"
            />
            <div>
              <p className="text-white font-semibold leading-tight">Al Mumin Travels</p>
              <p className="text-xs text-[#c9a24d]">Admin Portal</p>
            </div>
          </Link>
          <Link
            href="/"
            className="text-sm text-white/75 hover:text-[#c9a24d] inline-flex items-center gap-1.5 transition"
          >
            Back to Website
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="w-full max-w-md mx-auto my-8">
          <div className="bg-white rounded-2xl shadow-2xl overflow-hidden border border-[#c9a24d]/30">
            <div className="px-7 pt-7 pb-5 border-b border-border bg-[#f6f9f7]">
              <div className="w-11 h-11 rounded-xl bg-[#0f2f24] flex items-center justify-center mb-4">
                <Lock className="w-5 h-5 text-[#c9a24d]" />
              </div>
              <h1 className="text-2xl font-semibold text-[#0f2f24]">
                {status.setupRequired ? "Create Admin Account" : "Admin Sign In"}
              </h1>
              <p className="text-sm text-muted-foreground mt-1">
                {status.setupRequired
                  ? "One-time setup to protect package management and Cloudinary uploads."
                  : "Sign in to upload, edit, and publish Umrah, Hajj, and Halal tour packages."}
              </p>
            </div>

            <form
              onSubmit={status.setupRequired ? handleInitialSetup : handleLogin}
              className="p-7 space-y-4"
            >
              {needsSetupBanner && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900 space-y-1">
                  <p className="font-semibold">Environment configuration required</p>
                  <p>
                    Add <code className="font-mono">MONGODB_URI</code>,{" "}
                    <code className="font-mono">CLOUDINARY_*</code>, and optionally{" "}
                    <code className="font-mono">ADMIN_EMAIL</code> /{" "}
                    <code className="font-mono">ADMIN_PASSWORD</code> in your environment
                    settings to enable sign-in and persistence.
                  </p>
                </div>
              )}

              {authError && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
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
                    required
                  />
                </div>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="admin-email" className="text-[#0f2f24]">
                  Admin Email
                </Label>
                <Input
                  id="admin-email"
                  type="email"
                  autoComplete="email"
                  placeholder="admin@almumintravels.co.uk"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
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
                    className="pr-10"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-[#0f2f24]"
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
                  "Complete Admin Setup"
                ) : (
                  "Sign In Securely"
                )}
              </Button>
            </form>
          </div>
        </div>

        <p className="text-center text-xs text-white/50">
          Protected with encrypted sessions, password hashing, and rate limiting.
        </p>
      </div>
    );
  }

  // Authenticated Dashboard
  return (
    <div className="min-h-screen bg-[#f4f7f5]">
      {/* Top Bar */}
      <header className="bg-[#0f2f24] text-white border-b border-[#c9a24d]/25 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <img
              src="/logo.jpeg"
              alt="Al Mumin Travels"
              className="h-9 w-9 rounded-lg object-cover border border-[#c9a24d]/40"
            />
            <div>
              <p className="font-semibold text-white leading-tight">
                Al Mumin Travels
              </p>
              <p className="text-xs text-[#c9a24d]">
                Package Management Console
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setSecurityOpen(true)}
              className="text-white/85 hover:text-white hover:bg-white/10"
            >
              <ShieldCheck className="w-4 h-4 mr-1.5 text-[#c9a24d]" />
              Security
            </Button>
            <Link href="/" target="_blank">
              <Button
                variant="ghost"
                size="sm"
                className="text-white/85 hover:text-white hover:bg-white/10"
              >
                <ExternalLink className="w-4 h-4 mr-1.5" />
                View Site
              </Button>
            </Link>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void handleLogout()}
              className="border-white/25 bg-transparent text-white hover:bg-white/10 hover:text-white"
            >
              <LogOut className="w-4 h-4 mr-1.5" />
              Sign Out
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        {/* Heading + Actions */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-[#0f2f24]/60">
              Signed in as {status.user?.email}
            </p>
            <h1 className="text-2xl sm:text-3xl font-semibold text-[#0f2f24] mt-0.5">
              Travel Packages
            </h1>
          </div>

          <div className="flex flex-wrap gap-2">
            {status.dbConnected && packages.length === 0 && !loadingPackages && (
              <Button
                variant="outline"
                disabled={seeding}
                onClick={() => void handleSeedDefaults()}
                className="border-[#0f2f24]/25 text-[#0f2f24] hover:bg-[#0f2f24]/5"
              >
                <Sparkles className="w-4 h-4 mr-2 text-[#c9a24d]" />
                {seeding ? "Importing..." : "Import Default Packages"}
              </Button>
            )}
            <Button
              disabled={!status.dbConnected}
              onClick={() => {
                setEditingPackage(null);
                setFormOpen(true);
              }}
              className="bg-[#c9a24d] hover:bg-[#b8923f] text-[#0f2f24] font-semibold"
            >
              <Plus className="w-4 h-4 mr-1.5" />
              Add Package
            </Button>
          </div>
        </div>

        {/* Service configuration notice */}
        {(!status.dbConnected || !status.cloudinaryConfigured) && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-sm text-amber-900 space-y-0.5">
              <p className="font-semibold">Finish connecting your backend services</p>
              <p className="text-xs text-amber-800">
                {!status.dbConnected &&
                  "MongoDB is not connected yet (set MONGODB_URI). "}
                {!status.cloudinaryConfigured &&
                  "Cloudinary is not configured yet (set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET)."}
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setSecurityOpen(true)}
              className="shrink-0 border-amber-300 bg-white text-amber-900 hover:bg-amber-100"
            >
              View Checklist
            </Button>
          </div>
        )}

        {notice && (
          <div
            className={`rounded-lg px-4 py-3 text-sm border flex items-center gap-2 ${
              notice.type === "ok"
                ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                : "bg-red-50 border-red-200 text-red-700"
            }`}
          >
            {notice.type === "ok" && <Check className="w-4 h-4 shrink-0" />}
            <span>{notice.text}</span>
          </div>
        )}

        {/* Summary Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-xl border border-border p-4">
            <p className="text-xs text-muted-foreground font-medium">Total Packages</p>
            <p className="text-2xl font-semibold text-[#0f2f24] mt-1">{counts.total}</p>
          </div>
          <div className="bg-white rounded-xl border border-border p-4">
            <p className="text-xs text-muted-foreground font-medium">Published</p>
            <p className="text-2xl font-semibold text-emerald-700 mt-1">{counts.active}</p>
          </div>
          <div className="bg-white rounded-xl border border-border p-4">
            <p className="text-xs text-muted-foreground font-medium">Umrah Packages</p>
            <p className="text-2xl font-semibold text-[#0f2f24] mt-1">{counts.umrah}</p>
          </div>
          <div className="bg-white rounded-xl border border-border p-4">
            <p className="text-xs text-muted-foreground font-medium">Hajj &amp; Halal Tours</p>
            <p className="text-2xl font-semibold text-[#0f2f24] mt-1">{counts.hajjAndHalal}</p>
          </div>
        </div>

        {/* Service Status Bar */}
        <div className="flex flex-wrap items-center gap-4 text-xs">
          <div className="inline-flex items-center gap-1.5 text-[#0f2f24]/80">
            <Database
              className={`w-3.5 h-3.5 ${
                status.dbConnected ? "text-emerald-600" : "text-amber-600"
              }`}
            />
            <span>MongoDB: {status.dbConnected ? "Connected" : "Not connected"}</span>
          </div>
          <div className="inline-flex items-center gap-1.5 text-[#0f2f24]/80">
            <ImageIcon
              className={`w-3.5 h-3.5 ${
                status.cloudinaryConfigured ? "text-emerald-600" : "text-amber-600"
              }`}
            />
            <span>
              Cloudinary: {status.cloudinaryConfigured ? "Ready" : "Not configured"}
            </span>
          </div>
        </div>

        {/* Filters & Search */}
        <div className="bg-white rounded-xl border border-border p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setActiveFilter("all")}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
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
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                    activeFilter === tier
                      ? "bg-[#0f2f24] text-white"
                      : "text-[#0f2f24]/75 hover:bg-[#0f2f24]/5"
                  }`}
                >
                  {TIER_LABELS[tier]} ({count})
                </button>
              );
            })}
          </div>

          <div className="relative w-full lg:w-72">
            <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              placeholder="Search packages..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 h-9 text-sm"
            />
          </div>
        </div>

        {/* Package Grid */}
        {loadingPackages ? (
          <div className="py-16 flex items-center justify-center gap-2 text-muted-foreground">
            <Loader2 className="w-5 h-5 animate-spin text-[#0f2f24]" />
            <span className="text-sm">Loading packages from MongoDB...</span>
          </div>
        ) : filteredPackages.length === 0 ? (
          <div className="bg-white rounded-2xl border border-dashed border-[#0f2f24]/20 py-16 px-6 text-center space-y-3">
            <p className="text-lg font-medium text-[#0f2f24]">
              {!status.dbConnected
                ? "Connect MongoDB to manage packages"
                : packages.length === 0
                  ? "No packages in MongoDB yet"
                  : "No matching packages"}
            </p>
            <p className="text-sm text-muted-foreground max-w-md mx-auto">
              {!status.dbConnected
                ? "Once MONGODB_URI is set in your environment, packages you upload here will appear automatically across the website."
                : packages.length === 0
                  ? "Create your first package or import the existing default site packages in one click."
                  : "Try clearing your search filter or switching to a different category."}
            </p>
            {status.dbConnected && packages.length === 0 && (
              <div className="flex flex-wrap justify-center gap-2 pt-2">
                <Button
                  variant="outline"
                  onClick={() => void handleSeedDefaults()}
                  disabled={seeding}
                >
                  <Sparkles className="w-4 h-4 mr-2 text-[#c9a24d]" />
                  Import Default Packages
                </Button>
                <Button
                  onClick={() => {
                    setEditingPackage(null);
                    setFormOpen(true);
                  }}
                  className="bg-[#0f2f24] hover:bg-[#194637] text-white"
                >
                  <Plus className="w-4 h-4 mr-1.5" />
                  Add First Package
                </Button>
              </div>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredPackages.map((pkg) => (
              <div
                key={pkg._id}
                className={`bg-white rounded-2xl border overflow-hidden shadow-sm transition flex flex-col ${
                  pkg.isActive ? "border-border" : "border-border opacity-75"
                }`}
              >
                <div className="relative h-44 bg-[#0f2f24]/10 overflow-hidden">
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

                  <div className="absolute top-3 left-3 flex items-center gap-1.5">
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

                <div className="p-5 flex-1 flex flex-col">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="text-lg font-semibold text-[#0f2f24] truncate">
                        {pkg.nights}
                      </h3>
                      <p className="text-sm text-muted-foreground line-clamp-2 mt-0.5">
                        {pkg.hotel}
                      </p>
                    </div>
                    <p className="text-lg font-bold text-[#0f2f24] shrink-0">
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
                      className="text-xs text-[#0f2f24] hover:bg-[#0f2f24]/5 px-2.5"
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

                    <div className="flex items-center gap-1">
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
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      <PackageFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        editingPackage={editingPackage}
        cloudinaryConfigured={status.cloudinaryConfigured}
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
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete package?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes <strong>{deleteTarget?.nights}</strong> from
              MongoDB and deletes its uploaded Cloudinary image if one is attached.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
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
