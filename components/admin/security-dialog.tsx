"use client";

import { useState } from "react";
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
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  UserCheck,
} from "lucide-react";

interface AdminStatusSnapshot {
  mongoConfigured: boolean;
  dbConnected: boolean;
  cloudinaryConfigured: boolean;
  envAuthConfigured: boolean;
  user: {
    email: string;
    name: string;
    source: "env" | "db";
  } | null;
}

interface SecurityDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  status: AdminStatusSnapshot;
  authHeaders: () => Record<string, string>;
}

export function SecurityDialog({
  open,
  onOpenChange,
  status,
  authHeaders,
}: SecurityDialogProps) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: "ok" | "error"; text: string } | null>(null);

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);

    if (newPassword.length < 8) {
      setMessage({ type: "error", text: "New password must be at least 8 characters." });
      return;
    }
    if (newPassword !== confirmPassword) {
      setMessage({ type: "error", text: "New passwords do not match." });
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/admin/change-password", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "XMLHttpRequest",
          ...authHeaders(),
        },
        credentials: "include",
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage({ type: "error", text: data?.error || "Could not update password." });
        return;
      }

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setMessage({ type: "ok", text: "Your password has been updated." });
    } catch {
      setMessage({ type: "error", text: "Network error while updating password." });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100%-1.5rem)] sm:max-w-md max-h-[90vh] overflow-y-auto border-[#c9a24d]/30 p-0 gap-0 rounded-2xl [&_[data-slot=dialog-close]]:text-white/80 [&_[data-slot=dialog-close]]:hover:text-white">
        <DialogHeader className="px-5 sm:px-6 pt-5 sm:pt-6 pb-4 bg-[#0f2f24] text-white sticky top-0 z-10 text-left">
          <DialogTitle className="flex items-center gap-2 text-white text-lg">
            <KeyRound className="w-5 h-5 text-[#c9a24d]" />
            Account &amp; Password
          </DialogTitle>
          <DialogDescription className="text-white/75 text-sm">
            Manage your sign-in details for the admin panel.
          </DialogDescription>
        </DialogHeader>

        <div className="p-5 sm:p-6 space-y-5 bg-white">
          <div className="rounded-xl bg-[#f6f9f7] border border-[#0f2f24]/10 p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#0f2f24] text-[#c9a24d] flex items-center justify-center shrink-0">
              <UserCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#0f2f24] truncate">
                {status.user?.name || "Administrator"}
              </p>
              <p className="text-xs text-muted-foreground truncate">
                {status.user?.email}
              </p>
            </div>
          </div>

          {!status.dbConnected && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 flex items-start gap-2.5 text-xs text-amber-900">
              <AlertCircle className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
              <p>
                The database is currently unavailable. Please complete server setup in your
                hosting settings to save or edit packages.
              </p>
            </div>
          )}

          {status.user?.source === "db" ? (
            <form onSubmit={handleChangePassword} className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-[#0f2f24]">Change Password</p>
                <button
                  type="button"
                  onClick={() => setShowPasswords((prev) => !prev)}
                  className="text-xs text-[#0f2f24]/70 hover:text-[#0f2f24] inline-flex items-center gap-1"
                >
                  {showPasswords ? (
                    <>
                      <EyeOff className="w-3.5 h-3.5" />
                      Hide
                    </>
                  ) : (
                    <>
                      <Eye className="w-3.5 h-3.5" />
                      Show
                    </>
                  )}
                </button>
              </div>

              {message && (
                <div
                  role={message.type === "ok" ? "status" : "alert"}
                  className={`rounded-lg px-3.5 py-2.5 text-sm border flex items-center gap-2 ${
                    message.type === "ok"
                      ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                      : "bg-red-50 border-red-200 text-red-700"
                  }`}
                >
                  {message.type === "ok" ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                  ) : (
                    <AlertCircle className="w-4 h-4 shrink-0" />
                  )}
                  <span>{message.text}</span>
                </div>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="curr-pw">Current Password</Label>
                <Input
                  id="curr-pw"
                  type={showPasswords ? "text" : "password"}
                  autoComplete="current-password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="h-10"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="new-pw">New Password</Label>
                  <Input
                    id="new-pw"
                    type={showPasswords ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="Min 8 characters"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    minLength={8}
                    className="h-10"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="conf-pw">Confirm Password</Label>
                  <Input
                    id="conf-pw"
                    type={showPasswords ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="Re-enter password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    minLength={8}
                    className="h-10"
                    required
                  />
                </div>
              </div>

              <Button
                type="submit"
                disabled={saving}
                className="w-full h-10 bg-[#0f2f24] hover:bg-[#194637] text-white"
              >
                {saving ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Updating...
                  </>
                ) : (
                  "Update Password"
                )}
              </Button>
            </form>
          ) : (
            <div className="rounded-xl bg-[#f6f9f7] border border-[#0f2f24]/15 px-4 py-3.5 text-sm text-[#0f2f24]/85 leading-relaxed">
              Your password is managed in your hosting settings. To change it, update your
              account settings there and restart the app.
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
