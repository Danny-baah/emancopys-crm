"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import {
  MapPin,
  Phone,
  Mail,
  MoreHorizontal,
  ChevronLeft,
  ChevronRight,
  Eye,
  Edit,
  Trash2,
  CheckCircle,
  UserCheck,
  UserPlus,
  Loader2,
  Check,
  ShieldAlert,
} from "lucide-react";
import { SalesStatus, Role } from "@/lib/generated/prisma/enums";
import { ORDERED_SALES_STATUSES, SALES_STATUS_CONFIG } from "@/lib/constants/sales";
import { deleteLead, updateLeadStatus, assignLead } from "@/actions/leads";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface LeadItem {
  id: string;
  companyName: string;
  contactPerson: string;
  phone: string | null;
  email: string | null;
  jobTitle: string | null;
  industry: string | null;
  location: string | null;
  status: SalesStatus;
  source: string | null;
  estimatedValue: number | null;
  createdAt: Date;
  assignedTo: {
    id: string;
    name: string | null;
    email: string | null;
  } | null;
  createdBy: {
    id: string;
    name: string | null;
  };
  activities?: {
    activityType: string;
    title: string;
    createdAt: Date;
  }[];
}

export interface ActiveEmployeeItem {
  id: string;
  name: string | null;
  email: string | null;
  role: Role;
  jobTitle?: string | null;
}

interface LeadTableProps {
  leads: LeadItem[];
  totalCount: number;
  currentPage: number;
  totalPages: number;
  currentUserId: string;
  isAdmin: boolean;
  activeEmployees?: ActiveEmployeeItem[];
}

export function LeadTable({
  leads,
  totalCount,
  currentPage,
  totalPages,
  currentUserId,
  isAdmin,
  activeEmployees = [],
}: LeadTableProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<LeadItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Status Change Dialog state
  const [statusTarget, setStatusTarget] = useState<LeadItem | null>(null);
  const [newStatus, setNewStatus] = useState<SalesStatus>(SalesStatus.NEW_LEAD);

  // Assignment Dialog state
  const [assignTarget, setAssignTarget] = useState<LeadItem | null>(null);
  const [selectedAssigneeId, setSelectedAssigneeId] = useState<string>("");
  const [isAssigning, setIsAssigning] = useState(false);

  function toggleSelectAll() {
    if (selectedIds.length === leads.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(leads.map((l) => l.id));
    }
  }

  function toggleSelectRow(id: string) {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter((item) => item !== id));
    } else {
      setSelectedIds([...selectedIds, id]);
    }
  }

  function goToPage(page: number) {
    if (page < 1 || page > totalPages) return;
    const params = new URLSearchParams(searchParams.toString());
    params.set("page", page.toString());
    router.push(`${pathname}?${params.toString()}`);
  }

  async function handleDeleteConfirm() {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await deleteLead(deleteTarget.id);
      toast.success(`Lead "${deleteTarget.companyName}" deleted successfully`);
      setDeleteTarget(null);
      router.refresh();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to delete lead.";
      toast.error(message);
    } finally {
      setIsDeleting(false);
    }
  }

  async function handleStatusConfirm() {
    if (!statusTarget) return;
    try {
      await updateLeadStatus(statusTarget.id, newStatus);
      toast.success(`Status updated to ${newStatus}`);
      setStatusTarget(null);
      router.refresh();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to update status.";
      toast.error(message);
    }
  }

  async function handleAssignConfirm() {
    if (!assignTarget) return;
    setIsAssigning(true);
    try {
      const res = await assignLead(assignTarget.id, selectedAssigneeId || null);
      if (res.success) {
        const empName = res.assignedTo?.name || "Unassigned";
        toast.success(
          selectedAssigneeId
            ? `Lead "${assignTarget.companyName}" assigned to ${empName}`
            : `Lead "${assignTarget.companyName}" moved to open pool`
        );
        setAssignTarget(null);
        router.refresh();
      }
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to assign lead.";
      toast.error(message);
    } finally {
      setIsAssigning(false);
    }
  }

  function getStatusBadge(status: SalesStatus) {
    const config = SALES_STATUS_CONFIG[status];
    if (config) {
      return `${config.bg} ${config.text} ${config.border}`;
    }
    return "bg-[#f4f7f5] text-[#556660] border-[#dbe3df]";
  }

  function formatDate(date: Date) {
    return new Intl.DateTimeFormat("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).format(new Date(date));
  }

  function formatCurrency(val: number | null) {
    if (val === null || val === undefined) return "—";
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }).format(val);
  }

  function getAvatarColor(name: string) {
    const colors = [
      "bg-[#fdeee9] text-[#c76545]",
      "bg-[#eef5f4] text-[#1f4847]",
      "bg-[#e8f6ed] text-[#2d7a4f]",
      "bg-[#eef7f3] text-[#34785c]",
      "bg-[#f1edfb] text-[#6d51c7]",
    ];
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
      hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    return colors[Math.abs(hash) % colors.length];
  }

  const startRecord = totalCount === 0 ? 0 : (currentPage - 1) * 10 + 1;
  const endRecord = Math.min(currentPage * 10, totalCount);

  return (
    <div className="space-y-4">
      {/* Table Container Card */}
      <div className="bg-white rounded-[24px] border border-[#e8ecea] shadow-[0_10px_30px_rgba(0,0,0,0.02)] overflow-hidden">
        {leads.length === 0 ? (
          <div className="py-16 text-center text-xs text-[#708078]">
            <p className="font-semibold text-sm text-[#182922]">No leads found</p>
            <p className="mt-1 text-[#8a9992]">
              Try adjusting your filters, adding a lead, or importing leads from Excel/CSV.
            </p>
          </div>
        ) : (
          <>
            {/* Mobile Cards View (Visible on screens < 768px) */}
            <div className="md:hidden divide-y divide-[#f0f3f1]">
              {leads.map((l) => {
                const isSelected = selectedIds.includes(l.id);
                const canDelete = isAdmin || l.createdBy.id === currentUserId;
                const initials = (l.companyName || "LD")
                  .split(" ")
                  .map((w) => w[0])
                  .slice(0, 2)
                  .join("")
                  .toUpperCase();
                const avatarColor = getAvatarColor(l.companyName);
                const statusConfig = SALES_STATUS_CONFIG[l.status] || {
                  label: l.status,
                  bg: "bg-[#f4f7f5]",
                  text: "text-[#556660]",
                  border: "border-[#dbe3df]",
                  step: 1,
                };

                return (
                  <div
                    key={l.id}
                    className={`p-4 space-y-3 transition-colors ${
                      isSelected ? "bg-[#f5f8f6]/70" : "bg-white"
                    }`}
                  >
                    {/* Header: Company, Est Value & Checkbox */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelectRow(l.id)}
                          className="w-4 h-4 rounded border-[#cbd5d0] text-[#1f4847] focus:ring-[#1f4847] cursor-pointer shrink-0"
                        />
                        <Link
                          href={`/leads/${l.id}`}
                          className="flex items-center gap-2 min-w-0 group"
                        >
                          <div
                            className={`w-8 h-8 rounded-full font-semibold text-xs flex items-center justify-center shrink-0 ${avatarColor}`}
                          >
                            {initials}
                          </div>
                          <div className="min-w-0">
                            <span className="font-semibold text-xs text-[#182922] group-hover:text-[#1f4847] transition-colors truncate block">
                              {l.companyName}
                            </span>
                            <span className="text-[10px] text-[#8a9992] truncate block">
                              {l.location || l.industry || "Prospect"}
                            </span>
                          </div>
                        </Link>
                      </div>

                      <div className="text-right shrink-0">
                        <span className="font-serif font-bold text-xs text-[#182922] block">
                          {formatCurrency(l.estimatedValue)}
                        </span>
                        <span className="text-[10px] text-[#8a9992]">
                          {formatDate(l.createdAt)}
                        </span>
                      </div>
                    </div>

                    {/* Contact person & direct phone/email shortcuts */}
                    <div className="flex items-center justify-between text-xs pt-1 border-t border-[#f7faf8]">
                      <div className="text-[11px] text-[#2c3d36] font-medium truncate max-w-[190px]">
                        {l.contactPerson}
                        {l.jobTitle && <span className="text-[#8a9992]"> • {l.jobTitle}</span>}
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {l.phone && (
                          <a
                            href={`tel:${l.phone}`}
                            className="p-1.5 rounded-lg bg-[#faf8f5] border border-[#ebdccb]/60 text-[#1f4847] hover:bg-[#eef5f4] transition-colors"
                            title="Call lead"
                          >
                            <Phone className="w-3.5 h-3.5" />
                          </a>
                        )}
                        {l.email && (
                          <a
                            href={`mailto:${l.email}`}
                            className="p-1.5 rounded-lg bg-[#faf8f5] border border-[#ebdccb]/60 text-[#1f4847] hover:bg-[#eef5f4] transition-colors"
                            title="Email lead"
                          >
                            <Mail className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>
                    </div>

                    {/* Status & Assignee Row */}
                    <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#f7faf8] flex-wrap">
                      {/* Status Button */}
                      <button
                        type="button"
                        onClick={() => {
                          setStatusTarget(l);
                          setNewStatus(l.status);
                        }}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-semibold border ${getStatusBadge(
                          l.status
                        )} cursor-pointer`}
                      >
                        <span>{statusConfig.step}.</span>
                        <span>{statusConfig.label}</span>
                      </button>

                      {/* Assignee Chip */}
                      {l.assignedTo ? (
                        isAdmin ? (
                          <button
                            type="button"
                            onClick={() => {
                              setAssignTarget(l);
                              setSelectedAssigneeId(l.assignedTo?.id || "");
                            }}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-[#fafbfb] border border-[#e8ecea] text-xs font-semibold text-[#182922] cursor-pointer"
                          >
                            <div className="w-5 h-5 rounded-full bg-[#1f4847] text-white text-[9px] font-semibold flex items-center justify-center shrink-0">
                              {(l.assignedTo.name || "EC").slice(0, 2).toUpperCase()}
                            </div>
                            <span className="truncate max-w-[100px]">{l.assignedTo.name}</span>
                          </button>
                        ) : (
                          <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-xl bg-[#fafbfb] border border-[#e8ecea] text-[11px] text-[#182922]">
                            <div className="w-4 h-4 rounded-full bg-[#1f4847] text-white text-[8px] font-semibold flex items-center justify-center shrink-0">
                              {(l.assignedTo.name || "EC").slice(0, 2).toUpperCase()}
                            </div>
                            <span className="truncate max-w-[100px]">{l.assignedTo.name}</span>
                          </div>
                        )
                      ) : isAdmin ? (
                        <button
                          type="button"
                          onClick={() => {
                            setAssignTarget(l);
                            setSelectedAssigneeId("");
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[#faf8f5] border border-[#ebdccb] text-[#96601a] text-[11px] font-semibold cursor-pointer"
                        >
                          <UserPlus className="w-3 h-3 text-[#ba7528]" />
                          <span>Assign</span>
                        </button>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-[#faf8f5] text-[#96601a] border border-[#ebdccb]/60">
                          Unassigned
                        </span>
                      )}

                      {/* Row Action Link */}
                      <Link
                        href={`/leads/${l.id}`}
                        className="p-1 text-xs font-semibold text-[#1f4847] hover:underline"
                      >
                        Details →
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Table View (Hidden on mobile) */}
            <div className="hidden md:block overflow-x-auto">
            <table className="w-full min-w-[800px] text-left text-xs">
              <thead>
                <tr className="border-b border-[#f0f3f1] text-[10px] font-semibold tracking-wider text-[#8a9992] uppercase bg-[#fafbfb]/60">
                  <th className="py-3.5 pl-5 pr-3 w-10">
                    <input
                      type="checkbox"
                      checked={
                        selectedIds.length === leads.length &&
                        leads.length > 0
                      }
                      onChange={toggleSelectAll}
                      className="w-4 h-4 rounded border-[#cbd5d0] text-[#1f4847] focus:ring-[#1f4847] cursor-pointer"
                    />
                  </th>
                  <th className="py-3.5 px-3 font-semibold">Lead / Organization</th>
                  <th className="py-3.5 px-3 font-semibold">Contact Person</th>
                  <th className="py-3.5 px-3 font-semibold">Status</th>
                  <th className="py-3.5 px-3 font-semibold">Phone / Email</th>
                  <th className="py-3.5 px-3 font-semibold">Est. Value</th>
                  <th className="py-3.5 px-3 font-semibold">Assigned To</th>
                  <th className="py-3.5 px-3 font-semibold">Date Added</th>
                  <th className="py-3.5 pr-5 pl-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f5f8f6]">
                {leads.map((l) => {
                  const isSelected = selectedIds.includes(l.id);
                  const canDelete = isAdmin || l.createdBy.id === currentUserId;
                  const initials = (l.companyName || "LD")
                    .split(" ")
                    .map((w) => w[0])
                    .slice(0, 2)
                    .join("")
                    .toUpperCase();
                  const avatarColor = getAvatarColor(l.companyName);

                  return (
                    <tr
                      key={l.id}
                      className={`hover:bg-[#fafbfb] transition-colors ${
                        isSelected ? "bg-[#f5f8f6]/50" : ""
                      }`}
                    >
                      {/* Checkbox */}
                      <td className="py-4 pl-5 pr-3">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelectRow(l.id)}
                          className="w-4 h-4 rounded border-[#cbd5d0] text-[#1f4847] focus:ring-[#1f4847] cursor-pointer"
                        />
                      </td>

                      {/* Lead / Organization */}
                      <td className="py-4 px-3">
                        <Link
                          href={`/leads/${l.id}`}
                          className="flex items-center gap-3 group"
                        >
                          <div
                            className={`w-9 h-9 rounded-full font-semibold text-xs flex items-center justify-center shrink-0 ${avatarColor}`}
                          >
                            {initials}
                          </div>
                          <div>
                            <div className="font-semibold text-xs text-[#182922] group-hover:text-[#1f4847] transition-colors">
                              {l.companyName}
                            </div>
                            <div className="text-[11px] text-[#708078] flex items-center gap-1 mt-0.5">
                              {l.location && (
                                <>
                                  <MapPin className="w-3 h-3 text-[#9aa7a1] shrink-0" />
                                  <span>{l.location}</span>
                                </>
                              )}
                              {l.industry && (
                                <span className="text-[#a0aca6]">&bull; {l.industry}</span>
                              )}
                            </div>
                          </div>
                        </Link>
                      </td>

                      {/* Contact Person */}
                      <td className="py-4 px-3">
                        <div className="text-[#2c3d36] font-semibold text-xs">
                          {l.contactPerson}
                        </div>
                        {l.jobTitle && (
                          <div className="text-[11px] text-[#708078] mt-0.5">
                            {l.jobTitle}
                          </div>
                        )}
                      </td>

                      {/* Status */}
                      <td className="py-4 px-3">
                        <button
                          type="button"
                          onClick={() => {
                            setStatusTarget(l);
                            setNewStatus(l.status);
                          }}
                          className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-semibold border ${getStatusBadge(
                            l.status
                          )} hover:opacity-80 transition-opacity cursor-pointer`}
                          title="Click to update status"
                        >
                          {SALES_STATUS_CONFIG[l.status]?.label || l.status}
                        </button>
                      </td>

                      {/* Phone & Email */}
                      <td className="py-4 px-3">
                        <div className="space-y-1">
                          {l.phone ? (
                            <a
                              href={`tel:${l.phone}`}
                              className="flex items-center gap-1.5 text-[#3c4c45] hover:text-[#1f4847] transition-colors"
                            >
                              <Phone className="w-3 h-3 text-[#8a9992]" />
                              <span>{l.phone}</span>
                            </a>
                          ) : (
                            <span className="text-[#a0aca6]">—</span>
                          )}
                          {l.email && (
                            <a
                              href={`mailto:${l.email}`}
                              className="flex items-center gap-1.5 text-[#708078] hover:text-[#1f4847] transition-colors text-[11px]"
                            >
                              <Mail className="w-3 h-3 text-[#8a9992]" />
                              <span className="truncate max-w-[140px]">{l.email}</span>
                            </a>
                          )}
                        </div>
                      </td>

                      {/* Estimated Value */}
                      <td className="py-4 px-3 font-semibold text-[#182922]">
                        {formatCurrency(l.estimatedValue)}
                      </td>

                      {/* Assigned To */}
                      <td className="py-4 px-3">
                        {l.assignedTo ? (
                          isAdmin ? (
                            <button
                              type="button"
                              onClick={() => {
                                setAssignTarget(l);
                                setSelectedAssigneeId(l.assignedTo?.id || "");
                              }}
                              className="group inline-flex items-center gap-2 p-1 pl-1.5 pr-2.5 rounded-xl hover:bg-[#eef5f4] border border-transparent hover:border-[#badcd8] transition-all text-left cursor-pointer"
                              title="Click to reassign employee"
                            >
                              <div className="w-6 h-6 rounded-full bg-[#1f4847] text-white text-[10px] font-semibold flex items-center justify-center shrink-0 shadow-2xs group-hover:scale-105 transition-transform">
                                {(l.assignedTo.name || "EC")
                                  .split(" ")
                                  .map((w) => w[0])
                                  .slice(0, 2)
                                  .join("")
                                  .toUpperCase()}
                              </div>
                              <span className="font-semibold text-xs text-[#182922] group-hover:text-[#1f4847] truncate max-w-[120px]">
                                {l.assignedTo.name}
                              </span>
                            </button>
                          ) : (
                            <div className="inline-flex items-center gap-2">
                              <div className="w-6 h-6 rounded-full bg-[#1f4847] text-white text-[10px] font-semibold flex items-center justify-center shrink-0">
                                {(l.assignedTo.name || "EC")
                                  .split(" ")
                                  .map((w) => w[0])
                                  .slice(0, 2)
                                  .join("")
                                  .toUpperCase()}
                              </div>
                              <span className="font-semibold text-xs text-[#182922] truncate max-w-[120px]">
                                {l.assignedTo.name}
                              </span>
                            </div>
                          )
                        ) : isAdmin ? (
                          <button
                            type="button"
                            onClick={() => {
                              setAssignTarget(l);
                              setSelectedAssigneeId("");
                            }}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-[#faf8f5] hover:bg-[#f5ecdd] border border-[#ebdccb] text-[#96601a] text-[11px] font-semibold transition-colors cursor-pointer shadow-2xs"
                            title="Assign to team member"
                          >
                            <UserPlus className="w-3.5 h-3.5 text-[#ba7528]" />
                            <span>Assign</span>
                          </button>
                        ) : (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium bg-[#faf8f5] text-[#96601a] border border-[#ebdccb]/60">
                            Unassigned
                          </span>
                        )}
                      </td>

                      {/* Date Added */}
                      <td className="py-4 px-3 text-[#708078]">
                        {formatDate(l.createdAt)}
                      </td>

                      {/* Actions */}
                      <td className="py-4 pr-5 pl-3 text-right">
                        <div className="relative inline-block text-left">
                          <button
                            type="button"
                            onClick={() =>
                              setActiveMenuId(activeMenuId === l.id ? null : l.id)
                            }
                            className="p-1.5 rounded-lg text-[#8a9992] hover:text-[#182922] hover:bg-[#f0f3f1] transition-colors"
                          >
                            <MoreHorizontal className="w-4 h-4" />
                          </button>

                          {activeMenuId === l.id && (
                            <>
                              <div
                                className="fixed inset-0 z-30"
                                onClick={() => setActiveMenuId(null)}
                              />
                              <div className="absolute right-0 mt-1 w-44 rounded-xl bg-white border border-[#e1e6e3] shadow-lg p-1.5 z-40 animate-in fade-in zoom-in-95 text-left">
                                <Link
                                  href={`/leads/${l.id}`}
                                  className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs text-[#182922] hover:bg-[#f5f8f6] transition-colors"
                                  onClick={() => setActiveMenuId(null)}
                                >
                                  <Eye className="w-3.5 h-3.5 text-[#708078]" />
                                  <span>View Profile</span>
                                </Link>

                                <Link
                                  href={`/leads/${l.id}/edit`}
                                  className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs text-[#182922] hover:bg-[#f5f8f6] transition-colors"
                                  onClick={() => setActiveMenuId(null)}
                                >
                                  <Edit className="w-3.5 h-3.5 text-[#708078]" />
                                  <span>Edit Lead</span>
                                </Link>

                                <button
                                  type="button"
                                  onClick={() => {
                                    setActiveMenuId(null);
                                    setStatusTarget(l);
                                    setNewStatus(l.status);
                                  }}
                                  className="w-full flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs text-[#182922] hover:bg-[#f5f8f6] transition-colors text-left cursor-pointer"
                                >
                                  <CheckCircle className="w-3.5 h-3.5 text-[#708078]" />
                                  <span>Change Status</span>
                                </button>

                                {isAdmin && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setActiveMenuId(null);
                                      setAssignTarget(l);
                                      setSelectedAssigneeId(l.assignedTo?.id || "");
                                    }}
                                    className="w-full flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs text-[#182922] hover:bg-[#f5f8f6] transition-colors text-left cursor-pointer"
                                  >
                                    <UserCheck className="w-3.5 h-3.5 text-[#1f4847]" />
                                    <span>{l.assignedTo ? "Reassign Lead" : "Assign Lead"}</span>
                                  </button>
                                )}

                                {canDelete && (
                                  <>
                                    <div className="my-1 border-t border-[#f0f3f1]" />
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setActiveMenuId(null);
                                        setDeleteTarget(l);
                                      }}
                                      className="w-full flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs text-red-600 hover:bg-red-50 transition-colors text-left"
                                    >
                                      <Trash2 className="w-3.5 h-3.5 text-red-600" />
                                      <span>Delete Lead</span>
                                    </button>
                                  </>
                                )}
                              </div>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          </>
        )}
      </div>

      {/* Pagination Footer */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 px-2 py-2">
        <div className="text-xs text-[#708078]">
          Showing {startRecord} – {endRecord} of {totalCount} leads
        </div>

        {totalPages > 1 && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => goToPage(currentPage - 1)}
              disabled={currentPage <= 1}
              className="w-8 h-8 rounded-xl border border-[#e1e6e3] bg-white flex items-center justify-center text-[#556660] hover:border-[#cbd5d0] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => {
              const isActive = p === currentPage;
              return (
                <button
                  key={p}
                  type="button"
                  onClick={() => goToPage(p)}
                  className={`w-8 h-8 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                    isActive
                      ? "bg-[#1f4847] text-white shadow-2xs"
                      : "border border-[#e1e6e3] bg-white text-[#556660] hover:border-[#cbd5d0]"
                  }`}
                >
                  {p}
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => goToPage(currentPage + 1)}
              disabled={currentPage >= totalPages}
              className="w-8 h-8 rounded-xl border border-[#e1e6e3] bg-white flex items-center justify-center text-[#556660] hover:border-[#cbd5d0] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* Quick Status Change Dialog */}
      {statusTarget && (
        <Dialog open={Boolean(statusTarget)} onOpenChange={() => setStatusTarget(null)}>
          <DialogContent className="sm:max-w-md rounded-[24px] bg-white border border-[#e8ecea] p-6 sm:p-8">
            <DialogHeader>
              <DialogTitle className="font-serif text-xl font-semibold text-[#13231c]">
                Update Lead Status
              </DialogTitle>
              <DialogDescription className="text-xs text-[#708078] mt-1">
                Change pipeline status for &quot;{statusTarget.companyName}&quot;.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 pt-3">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[#182922]">
                  Select New Status
                </label>
                <select
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value as SalesStatus)}
                  className="w-full h-11 px-3.5 rounded-xl border border-[#e1e6e3] bg-white text-xs text-[#182922] focus:outline-none focus:border-[#1f4847] focus:ring-1 focus:ring-[#1f4847] transition-all"
                >
                  {ORDERED_SALES_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {SALES_STATUS_CONFIG[s].step}. {SALES_STATUS_CONFIG[s].label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#f0f3f1]">
                <button
                  type="button"
                  onClick={() => setStatusTarget(null)}
                  className="h-10 px-4 rounded-xl border border-[#e1e6e3] bg-white text-xs font-semibold text-[#556660] hover:border-[#cbd5d0] transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleStatusConfirm}
                  className="h-10 px-5 rounded-xl bg-[#1f4847] hover:bg-[#1f4847] text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  Save Status
                </button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Delete Lead Confirmation Dialog */}
      {deleteTarget && (
        <Dialog open={Boolean(deleteTarget)} onOpenChange={() => setDeleteTarget(null)}>
          <DialogContent className="sm:max-w-md rounded-[24px] bg-white border border-[#e8ecea] p-6 sm:p-8">
            <DialogHeader>
              <DialogTitle className="font-serif text-xl font-semibold text-red-600">
                Delete Lead Record?
              </DialogTitle>
              <DialogDescription className="text-xs text-[#556660] mt-1 leading-relaxed">
                Are you sure you want to delete &quot;{deleteTarget.companyName}&quot;? This action will permanently remove the lead profile and its associated activity history.
              </DialogDescription>
            </DialogHeader>

            <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-[#f0f3f1] mt-2">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setDeleteTarget(null)}
                className="h-10 px-4 rounded-xl border border-[#e1e6e3] bg-white text-xs font-semibold text-[#556660] hover:border-[#cbd5d0] transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleDeleteConfirm}
                className="h-10 px-5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60"
              >
                {isDeleting ? "Deleting..." : "Confirm Delete"}
              </button>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Quick Assign Lead Dialog (Admin Only) */}
      {isAdmin && assignTarget && (
        <Dialog open={Boolean(assignTarget)} onOpenChange={() => setAssignTarget(null)}>
          <DialogContent className="sm:max-w-md rounded-[26px] bg-white border border-[#e8ecea] p-6 sm:p-8">
            <DialogHeader>
              <DialogTitle className="font-serif text-xl font-semibold text-[#13231c]">
                Assign Lead
              </DialogTitle>
              <DialogDescription className="text-xs text-[#708078] mt-1">
                Choose an employee to manage &quot;{assignTarget.companyName}&quot;.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 pt-3">
              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {activeEmployees.map((emp) => {
                  const empInitials = (emp.name || "EC")
                    .split(" ")
                    .map((w) => w[0])
                    .slice(0, 2)
                    .join("")
                    .toUpperCase();
                  const isSelected = selectedAssigneeId === emp.id;

                  return (
                    <div
                      key={emp.id}
                      onClick={() => setSelectedAssigneeId(emp.id)}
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

                <div
                  onClick={() => setSelectedAssigneeId("")}
                  className={`p-3 rounded-2xl border transition-all cursor-pointer flex items-center justify-between ${
                    selectedAssigneeId === ""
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

                  {selectedAssigneeId === "" && (
                    <div className="w-5 h-5 rounded-full bg-[#ba7528] text-white flex items-center justify-center shrink-0">
                      <Check className="w-3 h-3" />
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#f0f3f1]">
                <button
                  type="button"
                  disabled={isAssigning}
                  onClick={() => setAssignTarget(null)}
                  className="h-10 px-4 rounded-xl border border-[#e1e6e3] bg-white text-xs font-semibold text-[#556660] hover:border-[#cbd5d0] transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isAssigning}
                  onClick={handleAssignConfirm}
                  className="h-10 px-5 rounded-xl bg-[#1f4847] hover:bg-[#1f4847] text-white text-xs font-semibold transition-colors cursor-pointer flex items-center gap-2 disabled:opacity-60"
                >
                  {isAssigning && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Save Assignment</span>
                </button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
