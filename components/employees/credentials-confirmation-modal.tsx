"use client";

import { useState } from "react";
import { Check, Copy, ShieldAlert, ArrowRight, UserCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

interface CredentialsConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  employeeName: string;
  email: string;
  temporaryPassword: string;
  isReset?: boolean;
}

export function CredentialsConfirmationModal({
  isOpen,
  onClose,
  employeeName,
  email,
  temporaryPassword,
  isReset = false,
}: CredentialsConfirmationModalProps) {
  const [copiedField, setCopiedField] = useState<string | null>(null);

  if (!isOpen) return null;

  async function handleCopy(text: string, fieldName: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(fieldName);
      toast.success(`${fieldName} copied to clipboard!`);
      setTimeout(() => setCopiedField(null), 2500);
    } catch {
      toast.error("Failed to copy to clipboard.");
    }
  }

  function handleCopyAll() {
    const loginUrl =
      typeof window !== "undefined"
        ? `${window.location.origin}/login`
        : "https://crm.emancopys.com/login";

    const text = [
      "========================================",
      " EmanCopys CRM - Employee Credentials",
      "========================================",
      `Name: ${employeeName}`,
      `Login Email: ${email}`,
      `Temporary Password: ${temporaryPassword}`,
      `Portal URL: ${loginUrl}`,
      "----------------------------------------",
      "SECURITY NOTICE:",
      "You will be required to change this temporary password",
      "to a secure permanent password upon your first sign in.",
      "========================================",
    ].join("\n");

    handleCopy(text, "Complete credentials package");
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg bg-white rounded-3xl p-6 sm:p-8 shadow-2xl border border-[#e7e1d5] space-y-6">
        {/* Header */}
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-[#f0f7f3] border border-[#d6ebd9] flex items-center justify-center text-[#1f4847] shrink-0">
            <UserCheck className="w-6 h-6" />
          </div>
          <div>
            <h3 className="font-serif text-xl sm:text-2xl font-bold text-[#0f0e0c]">
              {isReset ? "Password Reset Successfully" : "Employee Account Created"}
            </h3>
            <p className="text-xs text-[#5f6964] mt-0.5">
              Secure credentials have been provisioned for {employeeName}.
            </p>
          </div>
        </div>

        {/* Warning Banner */}
        <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-[#fff9ee] border border-[#f2dfb8] text-xs text-[#7d560c]">
          <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-[#b27914]" />
          <div className="leading-relaxed">
            <strong className="font-semibold block mb-0.5">
              Display Notice (Shown Only Once)
            </strong>
            Please copy or transmit these credentials to the employee now. For security reasons, this temporary password is encrypted in the database and cannot be retrieved again.
          </div>
        </div>

        {/* Credentials Box */}
        <div className="p-4 sm:p-5 rounded-2xl bg-[#faf6f0] border border-[#ebdccb] space-y-3.5 text-xs">
          {/* Employee Name */}
          <div className="flex items-center justify-between">
            <span className="text-[#6b6052] font-medium">Employee Name:</span>
            <span className="font-semibold text-[#0f0e0c]">{employeeName}</span>
          </div>

          {/* Login Email */}
          <div className="flex items-center justify-between gap-2">
            <span className="text-[#6b6052] font-medium">Login Email:</span>
            <div className="flex items-center gap-2">
              <span className="font-mono font-semibold text-[#0f0e0c]">
                {email}
              </span>
              <button
                type="button"
                onClick={() => handleCopy(email, "Email")}
                className="p-1 rounded-lg hover:bg-black/5 text-[#5f6964] transition-colors"
                title="Copy email"
              >
                {copiedField === "Email" ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          </div>

          {/* Temporary Password */}
          <div className="pt-2 border-t border-[#dfd2be] flex items-center justify-between gap-2">
            <div>
              <span className="text-[#6b6052] font-medium block">
                Temporary Password:
              </span>
              <span className="text-[10px] text-[#8a7f72]">
                Mandatory change on first sign in
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-sm font-bold text-[#1f4847] bg-white px-3 py-1.5 rounded-xl border border-[#d2c1af] select-all">
                {temporaryPassword}
              </span>
              <button
                type="button"
                onClick={() =>
                  handleCopy(temporaryPassword, "Temporary Password")
                }
                className="p-2 rounded-xl bg-[#1f4847] text-white hover:bg-[#163534] transition-colors"
                title="Copy temporary password"
              >
                {copiedField === "Temporary Password" ? (
                  <Check className="w-3.5 h-3.5" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
          <Button
            type="button"
            variant="outline"
            onClick={handleCopyAll}
            className="w-full sm:w-auto rounded-xl border-[#d2c1af] text-xs gap-2 font-medium"
          >
            {copiedField === "Complete credentials package" ? (
              <Check className="w-3.5 h-3.5 text-emerald-600" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
            <span>Copy Full Credentials Package</span>
          </Button>

          <Button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto bg-[#0f0e0c] hover:bg-[#1f4847] text-[#f5f1e8] rounded-xl text-xs gap-1.5 font-medium"
          >
            <span>Done & Continue</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );
}

