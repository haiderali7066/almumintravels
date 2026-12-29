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
import { CheckCircle2, Loader2, ShieldCheck, AlertCircle } from "lucide-react";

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
      setMessage({ type: "ok", text: "Admin password updated securely." });
    } catch {
      setMessage({ type: "error", text: "Network error while updating password." });
    } finally {
      setSaving(false);
    }
  }

  const checklist = [
    {
      label: "MongoDB Database",
      ok: status.dbConnected,
      hint: status.dbConnected
        ? "Connected and storing packages"
        : "Add MONGODB_URI to your environment variables",
    },
    {
      label: "Cloudinary Images",
      ok: status.cloudinaryConfigured,
      hint: status.cloudinaryConfigured
        ? "Ready for secure image uploads"
        : "Add CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET",
    },
    {
      label: "Admin Credentials",
      ok: status.envAuthConfigured || status.user?.source === "db",
      hint: status.envAuthConfigured
        ? "Managed via ADMIN_EMAIL / ADMIN_PASSWORD environment variables"
        : "Managed via hashed admin account in MongoDB",
    },
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg border-[#c9a24d]/30 p-0 overflow-hidden gap-0">
        <DialogHeader className="px-6 pt-6 pb-4 bg-[#0f2f24] text-white">
          <DialogTitle className="flex items-center gap-2 text-white">
            <ShieldCheck className="w-5 h-5 text-[#c9a24d]" />
            Security &amp; Integrations
          </DialogTitle>
          <DialogDescription className="text-white/75">
            Verify database/media configuration and manage your admin password.
          </DialogDescription>
        </DialogHeader>

        <div className="p-6 space-y-6 bg-white">
          <div className="space-y-2.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Service Readiness
            </p>
            {checklist.map((item) => (
              <div
                key={item.label}
                className="flex items-start gap-3 rounded-lg border border-border px-3.5 py-2.5"
              >
                {item.ok ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
                )}
                <div>
                  <p className="text-sm font-medium text-[#0f2f24]">{item.label}</p>
                  <p className="text-xs text-muted-foreground">{item.hint}</p>
                </div>
              </div>
            ))}
          </div>

          {status.user?.source === "db" ? (
            <form onSubmit={handleChangePassword} className="space-y-3 border-t border-border pt-5">
              <p className="text-sm font-semibold text-[#0f2f24]">Change Password</p>

              {message && (
                <div
                  className={`rounded-lg px-3.5 py-2.5 text-sm border ${
                    message.type === "ok"
                      ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                      : "bg-red-50 border-red-200 text-red-700"
                  }`}
                >
                  {message.text}
                </div>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="curr-pw">Current Password</Label>
                <Input
                  id="curr-pw"
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  required
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="new-pw">New Password</Label>
                  <Input
                    id="new-pw"
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    minLength={8}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="conf-pw">Confirm Password</Label>
                  <Input
                    id="conf-pw"
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    minLength={8}
                    required
                  />
                </div>
              </div>
              <Button
                type="submit"
                disabled={saving}
                className="w-full bg-[#0f2f24] hover:bg-[#194637] text-white"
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
            <div className="rounded-lg bg-[#f6f9f7] border border-[#0f2f24]/15 px-4 py-3 text-xs text-[#0f2f24]/80">
              Your admin password is managed via the <strong>ADMIN_PASSWORD</strong> environment
              variable. To rotate it, update that secret in your hosting settings and restart the
              server.
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
