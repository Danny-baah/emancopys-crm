"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Edit, KeyRound, Loader2, CheckCircle2, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toggleEmployeeStatus } from "@/actions/employees";
import { ResetPasswordDialog } from "@/components/employees/reset-password-dialog";

interface EmployeeDetailActionsProps {
  employee: {
    id: string;
    name: string;
    email: string;
    isActive: boolean;
  };
  isSelf: boolean;
}

export function EmployeeDetailActions({
  employee,
  isSelf,
}: EmployeeDetailActionsProps) {
  const router = useRouter();
  const [resetDialogOpen, setResetDialogOpen] = useState(false);
  const [isToggling, setIsToggling] = useState(false);

  async function handleToggleStatus() {
    if (isSelf) {
      toast.error("You cannot deactivate your own administrator account.");
      return;
    }

    const actionText = employee.isActive ? "deactivate" : "activate";
    if (
      !confirm(
        `Are you sure you want to ${actionText} ${employee.name}'s account?\n\n${
          employee.isActive
            ? "Deactivating immediately blocks sign-in access."
            : "Activating restores sign-in access."
        }`
      )
    ) {
      return;
    }

    setIsToggling(true);
    try {
      await toggleEmployeeStatus(employee.id, !employee.isActive);
      toast.success(
        `Account for ${employee.name} ${
          employee.isActive ? "deactivated" : "activated"
        }.`
      );
      router.refresh();
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to change account status.";
      toast.error(message);
    } finally {
      setIsToggling(false);
    }
  }

  return (
    <>
      {resetDialogOpen && (
        <ResetPasswordDialog
          isOpen={true}
          onClose={() => setResetDialogOpen(false)}
          employee={employee}
          onSuccess={() => router.refresh()}
        />
      )}

      <div className="flex flex-wrap items-center gap-2">
        {/* Reset Password */}
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => setResetDialogOpen(true)}
          className="rounded-xl text-xs gap-1.5 bg-white border-[#dcd5c7] hover:bg-[#faf6f0] text-[#0f0e0c]"
        >
          <KeyRound className="w-3.5 h-3.5 text-[#ba7528]" />
          <span>Reset Password</span>
        </Button>

        {/* Edit Account */}
        <Link href={`/employees/${employee.id}/edit`}>
          <Button
            size="sm"
            variant="outline"
            className="rounded-xl text-xs gap-1.5 bg-white border-[#dcd5c7] hover:bg-[#faf6f0] text-[#0f0e0c]"
          >
            <Edit className="w-3.5 h-3.5 text-[#5f6964]" />
            <span>Edit Profile</span>
          </Button>
        </Link>

        {/* Activate / Deactivate Account */}
        {!isSelf && (
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={handleToggleStatus}
            disabled={isToggling}
            className={`rounded-xl text-xs gap-1.5 font-medium ${
              employee.isActive
                ? "border-red-200 text-red-700 hover:bg-red-50"
                : "border-emerald-200 text-emerald-700 hover:bg-emerald-50"
            }`}
          >
            {isToggling ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : employee.isActive ? (
              <>
                <XCircle className="w-3.5 h-3.5 text-red-600" />
                <span>Deactivate Account</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                <span>Activate Account</span>
              </>
            )}
          </Button>
        )}
      </div>
    </>
  );
}

