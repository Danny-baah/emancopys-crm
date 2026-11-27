"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Lock, Sparkles, Loader2, KeyRound, Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { generateSecurePassword } from "@/lib/utils/password-generator";
import { resetEmployeePassword } from "@/actions/employees";
import { CredentialsConfirmationModal } from "@/components/employees/credentials-confirmation-modal";

interface ResetPasswordDialogProps {
  isOpen: boolean;
  onClose: () => void;
  employee: {
    id: string;
    name: string;
    email: string;
  };
  onSuccess?: () => void;
}

export function ResetPasswordDialog({
  isOpen,
  onClose,
  employee,
  onSuccess,
}: ResetPasswordDialogProps) {
  const [temporaryPassword, setTemporaryPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [confirmationData, setConfirmationData] = useState<{
    temporaryPassword: string;
  } | null>(null);

  if (!isOpen && !confirmationData) return null;

  if (confirmationData) {
    return (
      <CredentialsConfirmationModal
        isOpen={true}
        onClose={() => {
          setConfirmationData(null);
          onClose();
          onSuccess?.();
        }}
        employeeName={employee.name}
        email={employee.email}
        temporaryPassword={confirmationData.temporaryPassword}
        isReset={true}
      />
    );
  }

  function handleGeneratePassword() {
    const generated = generateSecurePassword(14);
    setTemporaryPassword(generated);
    setConfirmPassword(generated);
    setShowPassword(true);
    toast.success("Generated strong temporary password!");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (!temporaryPassword || temporaryPassword.length < 8) {
      toast.error("Temporary password must be at least 8 characters long.");
      return;
    }

    if (temporaryPassword !== confirmPassword) {
      toast.error("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      await resetEmployeePassword({
        employeeId: employee.id,
        temporaryPassword,
        confirmPassword,
      });

      setConfirmationData({ temporaryPassword });
      toast.success(`Password reset for ${employee.name}.`);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to reset password.";
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="relative w-full max-w-md bg-white rounded-3xl p-6 sm:p-8 shadow-2xl border border-[#e7e1d5] space-y-6">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#faf6f0] border border-[#ebdccb] flex items-center justify-center text-[#96601a]">
            <KeyRound className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-serif text-xl font-bold text-[#0f0e0c]">
              Reset Employee Password
            </h3>
            <p className="text-xs text-[#5f6964] mt-0.5">
              Issue a temporary password for {employee.name}.
            </p>
          </div>
        </div>

        <div className="p-3 rounded-2xl bg-[#faf6f0] border border-[#ebdccb] text-xs text-[#6b6052] leading-relaxed">
          The employee will be required to create a new permanent password on their next sign-in.
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-semibold text-[#0f0e0c]">
                Temporary Password *
              </Label>
              <button
                type="button"
                onClick={handleGeneratePassword}
                className="text-[11px] font-semibold text-[#1f4847] hover:underline flex items-center gap-1 cursor-pointer"
              >
                <Sparkles className="w-3 h-3 text-[#1f4847]" />
                <span>Generate Strong Password</span>
              </button>
            </div>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8a9992] pointer-events-none" />
              <Input
                type={showPassword ? "text" : "password"}
                required
                value={temporaryPassword}
                onChange={(e) => setTemporaryPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                className="pl-10 pr-10 rounded-xl border-[#dcd5c7] text-sm focus:border-[#1f4847]"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#8a9992] hover:text-[#0f0e0c]"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-[#0f0e0c]">
              Confirm Temporary Password *
            </Label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8a9992] pointer-events-none" />
              <Input
                type={showPassword ? "text" : "password"}
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter temporary password"
                className="pl-10 rounded-xl border-[#dcd5c7] text-sm focus:border-[#1f4847]"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#f0f3f1]">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={loading}
              className="rounded-xl text-xs"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={loading}
              className="bg-[#0f0e0c] hover:bg-[#1f4847] text-[#f5f1e8] rounded-xl text-xs gap-1.5"
            >
              {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Reset & Generate Credentials</span>
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

