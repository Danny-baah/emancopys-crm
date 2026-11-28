"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import { toast } from "sonner";
import {
  Lock,
  Eye,
  EyeOff,
  ShieldAlert,
  ArrowRight,
  Loader2,
  CheckCircle2,
  LogOut,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { changeInitialPassword } from "@/actions/employees";

export default function ChangePasswordPage() {
  const router = useRouter();
  const { data: session, update } = useSession();

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");

  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const userName = session?.user?.name || "Team Member";
  const userEmail = session?.user?.email || "";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMessage(null);

    if (!currentPassword) {
      setErrorMessage("Please enter your current temporary password.");
      return;
    }

    if (!newPassword || newPassword.length < 8) {
      setErrorMessage("New password must be at least 8 characters long.");
      return;
    }

    if (newPassword !== confirmNewPassword) {
      setErrorMessage("The new passwords do not match. Please re-enter.");
      return;
    }

    if (newPassword === currentPassword) {
      setErrorMessage(
        "Your new password must be different from your temporary password."
      );
      return;
    }

    setLoading(true);
    try {
      await changeInitialPassword({
        currentPassword,
        newPassword,
        confirmNewPassword,
      });

      // Update the client session JWT to set mustChangePassword to false
      await update?.({ mustChangePassword: false });

      toast.success(
        "Password changed successfully! Welcome to your EmanCopys CRM workspace."
      );

      // Navigate to dashboard
      router.push("/dashboard");
      router.refresh();
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Failed to update password. Please check your temporary password and try again.";
      setErrorMessage(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#f5f1e8] flex flex-col justify-center items-center p-4 sm:p-6 lg:p-8">
      <div className="w-full max-w-[480px] bg-white rounded-3xl p-8 sm:p-10 shadow-2xl border border-[#e7e1d5] space-y-6">
        {/* Brand Header */}
        <div className="flex items-center justify-between pb-2 border-b border-[#f0eee9]">
          <div className="flex items-center gap-2.5">
            <Image
              src="/logo.png"
              alt="EmanCopys"
              width={120}
              height={30}
              style={{ width: "auto", height: "auto" }}
              className="h-7 w-auto object-contain"
              priority
            />
            <span className="text-[10px] font-semibold tracking-[0.2em] text-[#1f4847] uppercase border-l border-[#dcd5c7] pl-2.5">
              CRM
            </span>
          </div>

          <button
            type="button"
            onClick={() => signOut({ callbackUrl: "/login" })}
            className="text-xs text-[#708078] hover:text-[#0f0e0c] flex items-center gap-1 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>

        {/* Title & Mandatory Notice */}
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#fff9ee] border border-[#f2dfb8] text-[11px] font-semibold text-[#b27914]">
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>Security Action Required</span>
          </div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#0f0e0c]">
            Set Your Permanent Password
          </h1>
          <p className="text-xs text-[#5f6964] leading-relaxed">
            Welcome, <strong className="text-[#0f0e0c]">{userName}</strong> ({userEmail}). Your account was provisioned with a temporary administrator password. Please establish your permanent, private password before accessing the workspace.
          </p>
        </div>

        {/* Error Alert */}
        {errorMessage && (
          <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-800 leading-relaxed">
            {errorMessage}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Current Temporary Password */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-[#0f0e0c]">
              Current Temporary Password *
            </Label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8a9992] pointer-events-none" />
              <Input
                type={showCurrentPassword ? "text" : "password"}
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Enter temporary password provided by admin"
                className="pl-10 pr-10 rounded-xl border-[#dcd5c7] text-sm focus:border-[#1f4847]"
              />
              <button
                type="button"
                onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#8a9992] hover:text-[#0f0e0c]"
              >
                {showCurrentPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          {/* New Permanent Password */}
          <div className="space-y-1.5 pt-2 border-t border-[#f0eee9]">
            <Label className="text-xs font-semibold text-[#0f0e0c]">
              New Permanent Password *
            </Label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8a9992] pointer-events-none" />
              <Input
                type={showNewPassword ? "text" : "password"}
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                className="pl-10 pr-10 rounded-xl border-[#dcd5c7] text-sm focus:border-[#1f4847]"
              />
              <button
                type="button"
                onClick={() => setShowNewPassword(!showNewPassword)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#8a9992] hover:text-[#0f0e0c]"
              >
                {showNewPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
            {newPassword.length > 0 && (
              <div className="flex items-center gap-1.5 text-[11px] mt-1 text-[#5f6964]">
                <CheckCircle2
                  className={`w-3.5 h-3.5 ${
                    newPassword.length >= 8
                      ? "text-emerald-600"
                      : "text-[#8a9992]"
                  }`}
                />
                <span>At least 8 characters ({newPassword.length}/8)</span>
              </div>
            )}
          </div>

          {/* Confirm New Password */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-[#0f0e0c]">
              Confirm Permanent Password *
            </Label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8a9992] pointer-events-none" />
              <Input
                type={showNewPassword ? "text" : "password"}
                required
                value={confirmNewPassword}
                onChange={(e) => setConfirmNewPassword(e.target.value)}
                placeholder="Re-enter your new permanent password"
                className="pl-10 rounded-xl border-[#dcd5c7] text-sm focus:border-[#1f4847]"
              />
            </div>
          </div>

          {/* Submit Button */}
          <div className="pt-3">
            <Button
              type="submit"
              disabled={loading}
              className="w-full h-11 bg-[#0f0e0c] hover:bg-[#1f4847] text-[#f5f1e8] rounded-xl text-xs font-semibold gap-2 transition-all cursor-pointer shadow-sm"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  <span>Save Password & Access Workspace</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
