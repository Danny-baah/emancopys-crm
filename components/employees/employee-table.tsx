"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Role } from "@/lib/generated/prisma/enums";
import { toggleEmployeeStatus } from "@/actions/employees";
import { Badge } from "@/components/ui/badge";
import {
  Users,
  CheckCircle2,
  XCircle,
  Edit,
  Shield,
  Loader2,
  Calendar,
  KeyRound,
  Eye,
  Clock,
  Briefcase,
} from "lucide-react";
import { ResetPasswordDialog } from "@/components/employees/reset-password-dialog";

export interface EmployeeItem {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  jobTitle?: string | null;
  role: Role;
  isActive: boolean;
  mustChangePassword?: boolean;
  lastLoginAt?: Date | string | null;
  createdAt: Date | string;
  _count: {
    assignedLeads: number;
    assignedCustomers: number;
    responsibleOrders: number;
    assignedSaleTasks: number;
  };
}

interface EmployeeTableProps {
  employees: EmployeeItem[];
  currentUserId?: string;
  emptyMessage?: string;
}

export function EmployeeTable({
  employees,
  currentUserId,
  emptyMessage = "No employee accounts found.",
}: EmployeeTableProps) {
  const router = useRouter();
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [resetEmployee, setResetEmployee] = useState<{
    id: string;
    name: string;
    email: string;
  } | null>(null);

  async function handleToggleStatus(
    id: string,
    currentStatus: boolean,
    name: string
  ) {
    if (id === currentUserId) {
      toast.error("You cannot deactivate your own administrator account.");
      return;
    }

    const actionText = currentStatus ? "deactivate" : "activate";
    if (
      !confirm(
        `Are you sure you want to ${actionText} ${name}'s account?\n\n${
          currentStatus
            ? "Deactivating blocks sign-in access immediately while preserving all CRM records."
            : "Activating restores full CRM sign-in access."
        }`
      )
    ) {
      return;
    }

    setLoadingId(id);
    try {
      await toggleEmployeeStatus(id, !currentStatus);
      toast.success(
        `Account for ${name} ${currentStatus ? "deactivated" : "activated"}.`
      );
      router.refresh();
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to change account status.";
      toast.error(message);
    } finally {
      setLoadingId(null);
    }
  }

  function formatDate(d: Date | string | null | undefined) {
    if (!d) return "Never logged in";
    return new Intl.DateTimeFormat("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(d));
  }

  function formatShortDate(d: Date | string) {
    return new Intl.DateTimeFormat("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).format(new Date(d));
  }

  if (employees.length === 0) {
    return (
      <div className="py-16 text-center bg-white rounded-3xl border border-[#e7e1d5]">
        <div className="w-12 h-12 rounded-2xl bg-[#f0f7f3] text-[#1f4847] flex items-center justify-center mx-auto mb-3">
          <Users className="w-6 h-6" />
        </div>
        <p className="font-serif text-base text-[#0f0e0c] font-normal">
          {emptyMessage}
        </p>
        <p className="text-xs text-[#708078] mt-1 max-w-sm mx-auto">
          Add team members so they can log in with individual accounts, manage assigned leads, and track their pipeline.
        </p>
      </div>
    );
  }

  return (
    <>
      {resetEmployee && (
        <ResetPasswordDialog
          isOpen={true}
          onClose={() => setResetEmployee(null)}
          employee={resetEmployee}
          onSuccess={() => router.refresh()}
        />
      )}

      <div className="bg-white rounded-3xl border border-[#e7e1d5] shadow-xs overflow-hidden">
        {/* Mobile Employee Cards (Visible on screens < 768px) */}
        <div className="md:hidden divide-y divide-[#f5f2ed]">
          {employees.map((emp) => {
            const initials = (emp.name || "EC")
              .split(" ")
              .map((w) => w[0])
              .slice(0, 2)
              .join("")
              .toUpperCase();
            const isSelf = emp.id === currentUserId;

            return (
              <div key={emp.id} className="p-4 space-y-3 bg-white">
                {/* Employee Header */}
                <div className="flex items-start justify-between gap-2">
                  <Link
                    href={`/employees/${emp.id}`}
                    className="flex items-center gap-3 min-w-0 group"
                  >
                    <div className="w-10 h-10 rounded-full bg-[#1f4847] text-white font-semibold text-xs flex items-center justify-center shrink-0 shadow-xs">
                      {initials}
                    </div>
                    <div className="min-w-0">
                      <div className="font-semibold text-xs text-[#0f0e0c] group-hover:text-[#1f4847] transition-colors flex items-center gap-1.5">
                        <span className="truncate">{emp.name}</span>
                        {isSelf && (
                          <span className="text-[10px] text-[#4a8b87] font-semibold shrink-0">
                            (You)
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-[#5f6964] truncate">
                        {emp.email}
                      </div>
                      {emp.jobTitle && (
                        <div className="text-[10px] text-[#708078] flex items-center gap-1 mt-0.5">
                          <Briefcase className="w-2.5 h-2.5 text-[#8a9992]" />
                          <span className="truncate">{emp.jobTitle}</span>
                        </div>
                      )}
                    </div>
                  </Link>

                  <div className="shrink-0 flex flex-col items-end gap-1">
                    {emp.role === Role.ADMIN ? (
                      <Badge className="bg-[#f1edfb] text-[#6d51c7] border-[#ddd4f7] text-[9px] font-medium gap-1">
                        <Shield className="w-2.5 h-2.5" />
                        <span>Admin</span>
                      </Badge>
                    ) : (
                      <Badge className="bg-[#f0f7f3] text-[#1f4847] border-[#d6ebd9] text-[9px] font-medium">
                        Employee
                      </Badge>
                    )}

                    {emp.isActive ? (
                      <Badge className="bg-[#e8f6ed] text-[#2d7a4f] border-[#cbe8d5] text-[9px] font-medium gap-1">
                        <CheckCircle2 className="w-2.5 h-2.5" />
                        <span>Active</span>
                      </Badge>
                    ) : (
                      <Badge className="bg-[#faf6f0] text-[#786c5e] border-[#ebdccb] text-[9px] font-medium gap-1">
                        <XCircle className="w-2.5 h-2.5" />
                        <span>Deactivated</span>
                      </Badge>
                    )}
                  </div>
                </div>

                {/* Metadata Row */}
                <div className="flex items-center justify-between text-[11px] text-[#708078] pt-1 border-t border-[#f7faf8]">
                  <span>Joined: {formatDate(emp.createdAt)}</span>
                  <span>
                    Last Login:{" "}
                    {emp.lastLoginAt ? formatDate(emp.lastLoginAt) : "Never"}
                  </span>
                </div>

                {/* Actions Toolbar */}
                <div className="flex items-center justify-end gap-1.5 pt-2 border-t border-[#f7faf8] flex-wrap">
                  <Link
                    href={`/employees/${emp.id}`}
                    className="px-3 py-1.5 rounded-xl border border-[#e7e1d5] bg-white text-xs font-semibold text-[#0f0e0c] hover:bg-[#faf6f0] transition-colors shadow-2xs flex items-center gap-1"
                  >
                    <Eye className="w-3.5 h-3.5 text-[#708078]" />
                    <span>View</span>
                  </Link>

                  <Link
                    href={`/employees/${emp.id}/edit`}
                    className="px-3 py-1.5 rounded-xl border border-[#e7e1d5] bg-white text-xs font-semibold text-[#0f0e0c] hover:bg-[#faf6f0] transition-colors shadow-2xs flex items-center gap-1"
                  >
                    <Edit className="w-3.5 h-3.5 text-[#708078]" />
                    <span>Edit</span>
                  </Link>

                  <button
                    type="button"
                    onClick={() =>
                      setResetEmployee({
                        id: emp.id,
                        name: emp.name,
                        email: emp.email,
                      })
                    }
                    className="px-3 py-1.5 rounded-xl border border-[#e7e1d5] bg-white text-xs font-semibold text-[#ba7528] hover:bg-[#faf6f0] transition-colors shadow-2xs flex items-center gap-1 cursor-pointer"
                  >
                    <KeyRound className="w-3.5 h-3.5" />
                    <span>Reset</span>
                  </button>

                  {!isSelf && (
                    <button
                      type="button"
                      onClick={() =>
                        handleToggleStatus(emp.id, emp.isActive, emp.name)
                      }
                      disabled={loadingId === emp.id}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer shadow-2xs ${
                        emp.isActive
                          ? "text-red-700 hover:bg-red-50 border border-red-200 bg-white"
                          : "text-emerald-700 hover:bg-emerald-50 border border-emerald-200 bg-white"
                      }`}
                    >
                      {loadingId === emp.id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin inline" />
                      ) : emp.isActive ? (
                        "Deactivate"
                      ) : (
                        "Activate"
                      )}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Desktop Table View (Hidden on mobile) */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full min-w-[850px] text-left text-xs">
            <thead>
              <tr className="border-b border-[#f0eee9] bg-[#faf8f5] text-[10px] font-semibold tracking-wider text-[#708078] uppercase">
                <th className="py-3.5 px-6 font-semibold">Employee Name</th>
                <th className="py-3.5 px-4 font-semibold">Role</th>
                <th className="py-3.5 px-4 font-semibold">Account Status</th>
                <th className="py-3.5 px-4 font-semibold">Date Created</th>
                <th className="py-3.5 px-4 font-semibold">Last Login</th>
                <th className="py-3.5 px-6 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f5f2ed]">
              {employees.map((emp) => {
                const initials = (emp.name || "EC")
                  .split(" ")
                  .map((w) => w[0])
                  .slice(0, 2)
                  .join("")
                  .toUpperCase();
                const isSelf = emp.id === currentUserId;

                return (
                  <tr
                    key={emp.id}
                    className="hover:bg-[#faf8f5]/80 transition-colors"
                  >
                    {/* Employee Name & Email */}
                    <td className="py-4 px-6">
                      <Link
                        href={`/employees/${emp.id}`}
                        className="flex items-center gap-3 group"
                      >
                        <div className="w-9 h-9 rounded-full bg-[#1f4847] text-white font-semibold text-xs flex items-center justify-center shrink-0 shadow-xs">
                          {initials}
                        </div>
                        <div>
                          <div className="font-semibold text-xs text-[#0f0e0c] group-hover:text-[#1f4847] transition-colors flex items-center gap-1.5">
                            <span>{emp.name}</span>
                            {isSelf && (
                              <span className="text-[10px] text-[#4a8b87] font-semibold">
                                (You)
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-[#5f6964] truncate max-w-[220px]">
                            {emp.email}
                          </div>
                          {emp.jobTitle && (
                            <div className="text-[10px] text-[#708078] flex items-center gap-1 mt-0.5">
                              <Briefcase className="w-2.5 h-2.5 text-[#8a9992]" />
                              <span>{emp.jobTitle}</span>
                            </div>
                          )}
                        </div>
                      </Link>
                    </td>

                    {/* Role */}
                    <td className="py-4 px-4">
                      {emp.role === Role.ADMIN ? (
                        <Badge className="bg-[#f1edfb] text-[#6d51c7] border-[#ddd4f7] text-[10px] font-medium gap-1">
                          <Shield className="w-3 h-3" />
                          <span>Administrator</span>
                        </Badge>
                      ) : (
                        <Badge className="bg-[#f0f7f3] text-[#1f4847] border-[#d6ebd9] text-[10px] font-medium">
                          Employee
                        </Badge>
                      )}
                    </td>

                    {/* Account Status */}
                    <td className="py-4 px-4">
                      <div className="space-y-1">
                        {emp.isActive ? (
                          <Badge className="bg-[#e8f6ed] text-[#2d7a4f] border-[#cbe8d5] text-[10px] font-medium gap-1">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>Active</span>
                          </Badge>
                        ) : (
                          <Badge className="bg-[#faf6f0] text-[#786c5e] border-[#ebdccb] text-[10px] font-medium gap-1">
                            <XCircle className="w-3 h-3" />
                            <span>Deactivated</span>
                          </Badge>
                        )}
                        {emp.mustChangePassword && (
                          <div className="text-[10px] text-[#ba7528] font-medium flex items-center gap-1">
                            <KeyRound className="w-2.5 h-2.5" />
                            <span>Must change pwd</span>
                          </div>
                        )}
                      </div>
                    </td>

                    {/* Date Created */}
                    <td className="py-4 px-4 text-[#5f6964]">
                      <div className="flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-[#8a9992]" />
                        <span>{formatShortDate(emp.createdAt)}</span>
                      </div>
                    </td>

                    {/* Last Login */}
                    <td className="py-4 px-4 text-[#5f6964]">
                      <div className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-[#8a9992]" />
                        <span
                          className={
                            emp.lastLoginAt
                              ? "text-[#0f0e0c]"
                              : "text-[#8a9992] italic"
                          }
                        >
                          {formatDate(emp.lastLoginAt)}
                        </span>
                      </div>
                    </td>

                    {/* Actions: View Employee, Edit Employee, Activate/Deactivate, Reset Password */}
                    <td className="py-4 px-6 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {/* View Employee */}
                        <Link
                          href={`/employees/${emp.id}`}
                          className="px-2.5 py-1.5 rounded-xl text-xs font-medium text-[#1f4847] hover:bg-[#eef5f4] transition-colors flex items-center gap-1"
                          title="View Employee Profile & Activity"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">View</span>
                        </Link>

                        {/* Edit Employee */}
                        <Link
                          href={`/employees/${emp.id}/edit`}
                          className="p-1.5 rounded-xl text-[#5f6964] hover:text-[#0f0e0c] hover:bg-black/5 transition-colors"
                          title="Edit Employee"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </Link>

                        {/* Reset Password */}
                        <button
                          type="button"
                          onClick={() =>
                            setResetEmployee({
                              id: emp.id,
                              name: emp.name,
                              email: emp.email,
                            })
                          }
                          className="p-1.5 rounded-xl text-[#5f6964] hover:text-[#ba7528] hover:bg-[#faf6f0] transition-colors cursor-pointer"
                          title="Reset Employee Password"
                        >
                          <KeyRound className="w-3.5 h-3.5" />
                        </button>

                        {/* Activate/Deactivate */}
                        {!isSelf && (
                          <button
                            type="button"
                            onClick={() =>
                              handleToggleStatus(emp.id, emp.isActive, emp.name)
                            }
                            disabled={loadingId === emp.id}
                            className={`px-2.5 py-1 rounded-xl text-[11px] font-semibold transition-colors cursor-pointer ${
                              emp.isActive
                                ? "text-red-700 hover:bg-red-50 border border-red-200"
                                : "text-emerald-700 hover:bg-emerald-50 border border-emerald-200"
                            }`}
                          >
                            {loadingId === emp.id ? (
                              <Loader2 className="w-3 h-3 animate-spin inline" />
                            ) : emp.isActive ? (
                              "Deactivate"
                            ) : (
                              "Activate"
                            )}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
