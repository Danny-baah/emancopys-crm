"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { assignLead } from "@/actions/leads";
import { Role } from "@/lib/generated/prisma/enums";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  UserCheck,
  UserPlus,
  Mail,
  Briefcase,
  Check,
  Loader2,
  ShieldAlert,
  ArrowRightLeft,
} from "lucide-react";
import { toast } from "sonner";

export interface TeamMember {
  id: string;
  name: string | null;
  email: string | null;
  role: Role;
  jobTitle?: string | null;
}

interface LeadAssignmentCardProps {
  leadId: string;
  leadName: string;
  assignedTo: {
    id: string;
    name: string | null;
    email: string | null;
    role?: Role;
    jobTitle?: string | null;
  } | null;
  createdBy: {
    id: string;
    name: string | null;
    email?: string | null;
  } | null;
  isAdmin: boolean;
  activeEmployees: TeamMember[];
}

export function LeadAssignmentCard({
  leadId,
  leadName,
  assignedTo: initialAssignedTo,
  createdBy,
  isAdmin,
  activeEmployees,
}: LeadAssignmentCardProps) {
  const router = useRouter();
  const [assignedTo, setAssignedTo] = useState(initialAssignedTo);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isPending, setIsPending] = useState(false);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string>(
    initialAssignedTo?.id || ""
  );

  const initials = assignedTo?.name
    ? assignedTo.name
        .split(" ")
        .map((w) => w[0])
        .slice(0, 2)
        .join("")
        .toUpperCase()
    : "EC";

  async function handleAssign(newEmployeeId: string | null) {
    setIsPending(true);
    try {
      const res = await assignLead(leadId, newEmployeeId);
      if (res.success) {
        setAssignedTo(res.assignedTo);
        const name = res.assignedTo?.name || "Unassigned";
        toast.success(
          newEmployeeId
            ? `Lead successfully assigned to ${name}`
            : "Lead assignment removed (moved to open pool)"
        );
        setIsDialogOpen(false);
        router.refresh();
      }
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to assign lead.";
      toast.error(message);
    } finally {
      setIsPending(false);
    }
  }

  return (
    <>
      <div className="bg-white rounded-[24px] p-6 lg:p-7 border border-[#e8ecea] shadow-[0_10px_30px_rgba(0,0,0,0.02)] space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-[#f0f3f1]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#eef5f4] text-[#1f4847] border border-[#d0e4e2] flex items-center justify-center">
              <UserCheck className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-semibold text-sm text-[#182922]">
                Lead Ownership
              </h2>
              <p className="text-[11px] text-[#708078]">
                Assigned team consultant
              </p>
            </div>
          </div>

          {isAdmin && (
            <button
              type="button"
              onClick={() => {
                setSelectedEmployeeId(assignedTo?.id || "");
                setIsDialogOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#e1e6e3] hover:border-[#1f4847] bg-[#faf8f5] hover:bg-white text-[#182922] text-xs font-semibold transition-all cursor-pointer shadow-2xs"
            >
              <ArrowRightLeft className="w-3.5 h-3.5 text-[#1f4847]" />
              <span>{assignedTo ? "Reassign" : "Assign Lead"}</span>
            </button>
          )}
        </div>

        {/* Current Owner Details */}
        {assignedTo ? (
          <div className="p-4 rounded-2xl bg-[#fafbfb] border border-[#eef2f0] flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-full bg-[#1f4847] text-white font-semibold text-xs flex items-center justify-center shrink-0 shadow-xs ring-2 ring-[#e8f2ef]">
                {initials}
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-semibold text-xs text-[#182922]">
                    {assignedTo.name}
                  </span>
                  <Badge className="bg-[#f0f7f3] text-[#377b58] border-[#d6ebd9] text-[9px] font-medium">
                    Lead Owner
                  </Badge>
                  {assignedTo.role === Role.ADMIN && (
                    <Badge className="bg-[#f1edfb] text-[#6d51c7] border-[#ddd4f7] text-[9px] font-medium">
                      Admin
                    </Badge>
                  )}
                </div>

                {assignedTo.jobTitle && (
                  <div className="text-[11px] text-[#708078] flex items-center gap-1">
                    <Briefcase className="w-3 h-3 text-[#9aa7a1]" />
                    <span>{assignedTo.jobTitle}</span>
                  </div>
                )}

                {assignedTo.email && (
                  <div className="text-[11px] text-[#708078] flex items-center gap-1">
                    <Mail className="w-3 h-3 text-[#9aa7a1]" />
                    <a
                      href={`mailto:${assignedTo.email}`}
                      className="text-[#1f4847] hover:underline"
                    >
                      {assignedTo.email}
                    </a>
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="p-4 rounded-2xl bg-[#faf8f5] border border-[#ebdccb]/60 flex flex-col sm:flex-row sm:items-center items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#f5ecdd] border border-[#ebdccb] text-[#96601a] font-semibold text-xs flex items-center justify-center shrink-0">
                <UserPlus className="w-4 h-4" />
              </div>
              <div>
                <span className="font-semibold text-xs text-[#96601a] block">
                  Unassigned (Open Opportunity Pool)
                </span>
                <span className="text-[11px] text-[#786c5e] mt-0.5 block">
                  No employee is currently working on this lead.
                </span>
              </div>
            </div>

            {isAdmin && (
              <button
                type="button"
                onClick={() => {
                  setSelectedEmployeeId("");
                  setIsDialogOpen(true);
                }}
                className="w-full sm:w-auto px-4 py-2 sm:py-1.5 rounded-xl bg-[#0f0e0c] hover:bg-[#1f4847] text-white text-xs font-semibold transition-colors cursor-pointer shrink-0 shadow-2xs text-center"
              >
                Assign Now
              </button>
            )}
          </div>
        )}

        {/* Creator & Audit Footnote */}
        <div className="pt-2 border-t border-[#f0f3f1] flex items-center justify-between text-[11px] text-[#8a9992]">
          <span>
            Registered by:{" "}
            <strong className="font-medium text-[#182922]">
              {createdBy?.name || "System Admin"}
            </strong>
          </span>
          <span className="text-[10px] text-[#a0aca6]">
            Lead ID: {leadId.slice(0, 8)}...
          </span>
        </div>
      </div>

      {/* Admin Assignment Dialog */}
      {isAdmin && (
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent className="sm:max-w-md rounded-[26px] bg-white border border-[#e8ecea] p-6 sm:p-8">
            <DialogHeader>
              <DialogTitle className="font-serif text-xl font-semibold text-[#13231c]">
                Assign Lead to Team Member
              </DialogTitle>
              <DialogDescription className="text-xs text-[#708078] mt-1">
                Select an employee to take responsibility for &quot;{leadName}&quot;.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 pt-3">
              {/* Employee Selection List */}
              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {activeEmployees.map((emp) => {
                  const empInitials = (emp.name || "EC")
                    .split(" ")
                    .map((w) => w[0])
                    .slice(0, 2)
                    .join("")
                    .toUpperCase();
                  const isSelected = selectedEmployeeId === emp.id;

                  return (
                    <div
                      key={emp.id}
                      onClick={() => setSelectedEmployeeId(emp.id)}
                      className={`p-3 rounded-2xl border transition-all cursor-pointer flex items-center justify-between ${
                        isSelected
                          ? "bg-[#eef5f4] border-[#1f4847] shadow-2xs"
                          : "bg-white border-[#e8ecea] hover:bg-[#fafbfb]"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-8 h-8 rounded-full text-xs font-semibold flex items-center justify-center shrink-0 ${
                            isSelected
                              ? "bg-[#1f4847] text-white"
                              : "bg-[#e8ecea] text-[#182922]"
                          }`}
                        >
                          {empInitials}
                        </div>
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="font-semibold text-xs text-[#182922]">
                              {emp.name}
                            </span>
                            <Badge
                              className={`text-[8px] font-medium ${
                                emp.role === Role.ADMIN
                                  ? "bg-[#f1edfb] text-[#6d51c7] border-[#ddd4f7]"
                                  : "bg-[#f0f7f3] text-[#377b58] border-[#d6ebd9]"
                              }`}
                            >
                              {emp.role === Role.ADMIN ? "Admin" : "Employee"}
                            </Badge>
                          </div>
                          <span className="text-[10px] text-[#708078] block">
                            {emp.email}
                          </span>
                        </div>
                      </div>

                      {isSelected && (
                        <div className="w-5 h-5 rounded-full bg-[#1f4847] text-white flex items-center justify-center shrink-0">
                          <Check className="w-3 h-3" />
                        </div>
                      )}
                    </div>
                  );
                })}

                {/* Option to clear assignment */}
                <div
                  onClick={() => setSelectedEmployeeId("")}
                  className={`p-3 rounded-2xl border transition-all cursor-pointer flex items-center justify-between ${
                    selectedEmployeeId === ""
                      ? "bg-[#faf8f5] border-[#ba7528] shadow-2xs"
                      : "bg-white border-[#e8ecea] hover:bg-[#fafbfb]"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-[#f9ebd7] text-[#ba7528] text-xs font-semibold flex items-center justify-center shrink-0">
                      <ShieldAlert className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="font-semibold text-xs text-[#182922] block">
                        Leave Unassigned
                      </span>
                      <span className="text-[10px] text-[#708078]">
                        Return lead to the open pool
                      </span>
                    </div>
                  </div>

                  {selectedEmployeeId === "" && (
                    <div className="w-5 h-5 rounded-full bg-[#ba7528] text-white flex items-center justify-center shrink-0">
                      <Check className="w-3 h-3" />
                    </div>
                  )}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#f0f3f1]">
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => setIsDialogOpen(false)}
                  className="h-10 px-4 rounded-xl border border-[#e1e6e3] bg-white text-xs font-semibold text-[#556660] hover:border-[#cbd5d0] transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => handleAssign(selectedEmployeeId || null)}
                  className="h-10 px-5 rounded-xl bg-[#1f4847] hover:bg-[#1f4847] text-white text-xs font-semibold transition-colors cursor-pointer flex items-center gap-2 disabled:opacity-60"
                >
                  {isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Save Assignment</span>
                </button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}

