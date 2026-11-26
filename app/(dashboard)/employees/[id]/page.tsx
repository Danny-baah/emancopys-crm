import { notFound } from "next/navigation";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth-utils";
import { getEmployeePerformance } from "@/actions/employees";
import { Badge } from "@/components/ui/badge";
import { Role } from "@/lib/generated/prisma/enums";
import { EmployeeDetailActions } from "@/components/employees/employee-detail-actions";
import {
  ArrowLeft,
  Shield,
  CheckCircle2,
  XCircle,
  Briefcase,
  CheckSquare,
  Clock,
  Mail,
  Phone,
  Building2,
  Calendar,
  KeyRound,
  Users,
  FileText,
  TrendingUp,
  FolderKanban,
  History,
} from "lucide-react";

interface EmployeeDetailPageProps {
  params: Promise<{
    id: string;
  }>;
}

export default async function EmployeeDetailPage({
  params,
}: EmployeeDetailPageProps) {
  const admin = await requireAdmin();
  const resolvedParams = await params;
  const data = await getEmployeePerformance(resolvedParams.id);

  if (!data) {
    notFound();
  }

  const {
    employee,
    metrics,
    assignedLeads,
    assignedCustomers,
    assignedQuotations,
    assignedProjects,
    wonOrders,
    outstandingTasks,
    recentAuditLogs,
  } = data;

  function formatCurrency(val: number) {
    return `€${val.toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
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

  const initials = (employee.name || "EC")
    .split(" ")
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  const isSelf = employee.id === admin.id;

  return (
    <div className="space-y-8 max-w-6xl mx-auto">
      {/* 1. Top Navigation Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <Link
          href="/employees"
          className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl border border-[#e7e1d5] bg-white text-xs font-medium text-[#5f6964] hover:text-[#0f0e0c] transition-colors self-start"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to All Employees</span>
        </Link>

        {/* Action Buttons: Reset Password, Edit Profile, Activate/Deactivate */}
        <EmployeeDetailActions
          employee={{
            id: employee.id,
            name: employee.name,
            email: employee.email,
            isActive: employee.isActive,
          }}
          isSelf={isSelf}
        />
      </div>

      {/* 2. Employee Profile Header Card */}
      <div className="bg-white rounded-3xl p-7 lg:p-8 border border-[#e7e1d5] shadow-xs flex flex-col md:flex-row md:items-start justify-between gap-6">
        <div className="flex items-start gap-4">
          <div className="w-16 h-16 rounded-3xl bg-[#1f4847] text-[#f5f1e8] font-serif text-2xl flex items-center justify-center shrink-0 shadow-sm">
            {initials}
          </div>
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="font-serif text-2xl lg:text-3xl font-bold text-[#0f0e0c]">
                {employee.name}
              </h1>
              {isSelf && (
                <span className="text-xs text-[#1f4847] font-semibold bg-[#f0f7f3] border border-[#d6ebd9] px-2 py-0.5 rounded-full">
                  You (Administrator)
                </span>
              )}
            </div>

            {/* Badges */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {employee.role === Role.ADMIN ? (
                <Badge className="bg-[#f1edfb] text-[#6d51c7] border-[#ddd4f7] text-[10px] font-medium gap-1">
                  <Shield className="w-3 h-3" />
                  <span>Administrator (Super Admin)</span>
                </Badge>
              ) : (
                <Badge className="bg-[#f0f7f3] text-[#1f4847] border-[#d6ebd9] text-[10px] font-medium">
                  Employee
                </Badge>
              )}

              {employee.isActive ? (
                <Badge className="bg-[#e8f6ed] text-[#2d7a4f] border-[#cbe8d5] text-[10px] font-medium gap-1">
                  <CheckCircle2 className="w-3 h-3" />
                  <span>Active Account</span>
                </Badge>
              ) : (
                <Badge className="bg-[#faf6f0] text-[#786c5e] border-[#ebdccb] text-[10px] font-medium gap-1">
                  <XCircle className="w-3 h-3" />
                  <span>Account Deactivated</span>
                </Badge>
              )}

              {employee.mustChangePassword && (
                <Badge className="bg-[#fff9ee] text-[#ba7528] border-[#f2dfb8] text-[10px] font-medium gap-1">
                  <KeyRound className="w-3 h-3" />
                  <span>Pending Initial Password Change</span>
                </Badge>
              )}
            </div>

            {/* Contact details */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 pt-3 text-xs text-[#5f6964]">
              <div className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-[#8a9992] shrink-0" />
                <span className="font-mono">{employee.email}</span>
              </div>
              {employee.phone && (
                <div className="flex items-center gap-2">
                  <Phone className="w-3.5 h-3.5 text-[#8a9992] shrink-0" />
                  <span>{employee.phone}</span>
                </div>
              )}
              {employee.jobTitle && (
                <div className="flex items-center gap-2">
                  <Briefcase className="w-3.5 h-3.5 text-[#8a9992] shrink-0" />
                  <span>{employee.jobTitle}</span>
                </div>
              )}
              <div className="flex items-center gap-2">
                <Building2 className="w-3.5 h-3.5 text-[#8a9992] shrink-0" />
                <span>{employee.organization || "EmanCopys"}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Timestamps */}
        <div className="text-left md:text-right border-t md:border-t-0 pt-4 md:pt-0 border-[#f0eee9] space-y-2 shrink-0">
          <div>
            <span className="text-[10px] text-[#708078] uppercase font-semibold tracking-wider block">
              Joined CRM
            </span>
            <span className="text-xs font-medium text-[#0f0e0c] mt-0.5 block">
              {formatShortDate(employee.createdAt)}
            </span>
          </div>
          <div>
            <span className="text-[10px] text-[#708078] uppercase font-semibold tracking-wider block">
              Last Sign-In
            </span>
            <span className="text-xs font-medium text-[#0f0e0c] mt-0.5 block">
              {formatDate(employee.lastLoginAt)}
            </span>
          </div>
        </div>
      </div>

      {/* 3. Operational Performance Metrics Grid */}
      <div>
        <h2 className="font-serif text-xl font-semibold text-[#0f0e0c]">
          Employee Performance Overview
        </h2>
        <p className="text-xs text-[#5f6964] mt-0.5">
          Derived from active CRM pipeline records, customer touchpoints, and completed transactions.
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {/* Metric 1: Leads Assigned */}
        <div className="p-5 rounded-2xl bg-[#faf8f5] border border-[#f0eee9]">
          <span className="text-[11px] font-medium text-[#708078] block">
            1. Leads Assigned
          </span>
          <span className="font-serif text-3xl font-semibold text-[#0f0e0c] mt-2 block">
            {metrics.leadsAssigned}
          </span>
          <span className="text-[10px] text-[#8a9992] mt-1 block">
            In portfolio
          </span>
        </div>

        {/* Metric 2: Leads Processed */}
        <div className="p-5 rounded-2xl bg-[#f0f7f3] border border-[#d6ebd9]">
          <span className="text-[11px] font-medium text-[#1f4847] block">
            2. Leads Processed
          </span>
          <span className="font-serif text-3xl font-semibold text-[#1f4847] mt-2 block">
            {metrics.leadsProcessed}
          </span>
          <span className="text-[10px] text-[#1f4847] mt-1 block">
            Advanced beyond new
          </span>
        </div>

        {/* Metric 3: Customers Contacted */}
        <div className="p-5 rounded-2xl bg-[#fbf5ee] border border-[#faecd8]">
          <span className="text-[11px] font-medium text-[#ba7528] block">
            3. Clients Contacted
          </span>
          <span className="font-serif text-3xl font-semibold text-[#ba7528] mt-2 block">
            {metrics.customersContacted}
          </span>
          <span className="text-[10px] text-[#ba7528] mt-1 block">
            Unique accounts
          </span>
        </div>

        {/* Metric 4: Conversations Logged */}
        <div className="p-5 rounded-2xl bg-[#eef5f4] border border-[#cbe2df]">
          <span className="text-[11px] font-medium text-[#1f4847] block">
            4. Conversations Logged
          </span>
          <span className="font-serif text-3xl font-semibold text-[#1f4847] mt-2 block">
            {metrics.conversationsDocumented}
          </span>
          <span className="text-[10px] text-[#5f706b] mt-1 block">
            Calls, comms & notes
          </span>
        </div>

        {/* Metric 5: Quotations Created */}
        <div className="p-5 rounded-2xl bg-[#f1edfb] border border-[#ddd4f7]">
          <span className="text-[11px] font-medium text-[#6d51c7] block">
            5. Quotations Created
          </span>
          <span className="font-serif text-3xl font-semibold text-[#6d51c7] mt-2 block">
            {metrics.quotationsCreated}
          </span>
          <span className="text-[10px] text-[#6d51c7] mt-1 block">
            Formal proposals
          </span>
        </div>

        {/* Metric 6: Orders Won */}
        <div className="p-5 rounded-2xl bg-[#e8f6ed] border border-[#cbe8d5]">
          <span className="text-[11px] font-medium text-[#2d7a4f] block">
            6. Orders Won
          </span>
          <span className="font-serif text-3xl font-semibold text-[#2d7a4f] mt-2 block">
            {metrics.ordersWon}
          </span>
          <span className="text-[10px] text-[#2d7a4f] mt-1 block">
            Closed deals
          </span>
        </div>

        {/* Metric 7: Revenue Generated (Featured) */}
        <div className="p-5 rounded-2xl bg-[#0f0e0c] text-white shadow-xs">
          <span className="text-[11px] font-medium text-[#9ab7b0] block">
            7. Revenue Generated
          </span>
          <span className="font-serif text-2xl font-semibold text-white mt-2 block">
            {formatCurrency(metrics.revenueGenerated)}
          </span>
          <span className="text-[10px] text-[#9ab7b0] mt-1 block">
            From won contracts
          </span>
        </div>

        {/* Metric 8: Outstanding Tasks */}
        <div className="p-5 rounded-2xl bg-white border border-[#e7e1d5]">
          <span className="text-[11px] font-medium text-[#708078] block">
            8. Outstanding Tasks
          </span>
          <span className="font-serif text-3xl font-semibold text-[#0f0e0c] mt-2 block">
            {metrics.outstandingTasksCount}
          </span>
          <span className="text-[10px] text-[#708078] mt-1 block">
            Pending completion
          </span>
        </div>
      </div>

      {/* 4. Assigned CRM Records: Leads, Customers, Quotations, Orders, Projects */}
      <div className="space-y-6">
        <div>
          <h2 className="font-serif text-xl font-semibold text-[#0f0e0c]">
            Assigned CRM Records & Portfolio
          </h2>
          <p className="text-xs text-[#5f6964] mt-0.5">
            Individual leads, customers, quotations, won orders, and production projects assigned to {employee.name}.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Assigned Leads */}
          <div className="bg-white rounded-3xl p-6 border border-[#e7e1d5] shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-serif text-base font-semibold text-[#0f0e0c] flex items-center gap-2">
                <Users className="w-4 h-4 text-[#1f4847]" />
                <span>Assigned Leads ({metrics.leadsAssigned})</span>
              </h3>
              <Link
                href="/leads"
                className="text-xs font-semibold text-[#1f4847] hover:underline"
              >
                View Leads
              </Link>
            </div>

            {assignedLeads.length === 0 ? (
              <div className="py-6 text-center text-xs text-[#708078]">
                No leads currently assigned to this employee.
              </div>
            ) : (
              <div className="space-y-2">
                {assignedLeads.map((l) => (
                  <div
                    key={l.id}
                    className="flex items-center justify-between p-3 rounded-2xl bg-[#faf8f5] border border-[#f0eee9]"
                  >
                    <div>
                      <Link
                        href={`/leads/${l.id}`}
                        className="font-semibold text-xs text-[#0f0e0c] hover:text-[#1f4847] hover:underline"
                      >
                        {l.companyName}
                      </Link>
                      <div className="text-[11px] text-[#5f6964]">
                        {l.contactPerson}
                      </div>
                    </div>
                    <Badge className="bg-white text-[#5f6964] border-[#dcd5c7] text-[10px]">
                      {l.status}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Assigned Customers */}
          <div className="bg-white rounded-3xl p-6 border border-[#e7e1d5] shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-serif text-base font-semibold text-[#0f0e0c] flex items-center gap-2">
                <Building2 className="w-4 h-4 text-[#1f4847]" />
                <span>Assigned Customers ({metrics.customersAssigned})</span>
              </h3>
              <Link
                href="/customers"
                className="text-xs font-semibold text-[#1f4847] hover:underline"
              >
                View Customers
              </Link>
            </div>

            {assignedCustomers.length === 0 ? (
              <div className="py-6 text-center text-xs text-[#708078]">
                No customers currently assigned to this employee.
              </div>
            ) : (
              <div className="space-y-2">
                {assignedCustomers.map((c) => (
                  <div
                    key={c.id}
                    className="flex items-center justify-between p-3 rounded-2xl bg-[#faf8f5] border border-[#f0eee9]"
                  >
                    <div>
                      <Link
                        href={`/customers/${c.id}`}
                        className="font-semibold text-xs text-[#0f0e0c] hover:text-[#1f4847] hover:underline"
                      >
                        {c.companyName}
                      </Link>
                      <div className="text-[11px] text-[#5f6964]">
                        {c.contactPerson} {c.industry ? `• ${c.industry}` : ""}
                      </div>
                    </div>
                    <span className="text-[10px] text-[#8a9992]">
                      {formatShortDate(c.createdAt)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Quotations Responsible */}
          <div className="bg-white rounded-3xl p-6 border border-[#e7e1d5] shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-serif text-base font-semibold text-[#0f0e0c] flex items-center gap-2">
                <FileText className="w-4 h-4 text-[#6d51c7]" />
                <span>Quotations ({metrics.quotationsCreated})</span>
              </h3>
              <Link
                href="/quotations"
                className="text-xs font-semibold text-[#1f4847] hover:underline"
              >
                All Quotations
              </Link>
            </div>

            {assignedQuotations.length === 0 ? (
              <div className="py-6 text-center text-xs text-[#708078]">
                No quotations created by or assigned to this employee.
              </div>
            ) : (
              <div className="space-y-2">
                {assignedQuotations.map((q) => (
                  <div
                    key={q.id}
                    className="flex items-center justify-between p-3 rounded-2xl bg-[#faf8f5] border border-[#f0eee9]"
                  >
                    <div>
                      <Link
                        href={`/quotations/${q.id}`}
                        className="font-mono font-semibold text-xs text-[#1f4847] hover:underline"
                      >
                        {q.quotationNumber}
                      </Link>
                      <div className="text-[11px] text-[#5f6964]">
                        {q.customer?.companyName || "Lead Proposal"}
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="font-serif text-xs font-semibold text-[#0f0e0c]">
                        {formatCurrency(q.quotationPrice)}
                      </span>
                      <div className="text-[10px] text-[#8a9992]">{q.status}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Won Orders */}
          <div className="bg-white rounded-3xl p-6 border border-[#e7e1d5] shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-serif text-base font-semibold text-[#0f0e0c] flex items-center gap-2">
                <Briefcase className="w-4 h-4 text-[#2d7a4f]" />
                <span>Won Orders ({wonOrders.length})</span>
              </h3>
              <Link
                href="/orders"
                className="text-xs font-semibold text-[#1f4847] hover:underline"
              >
                All Orders
              </Link>
            </div>

            {wonOrders.length === 0 ? (
              <div className="py-6 text-center text-xs text-[#708078]">
                No won orders recorded for this employee yet.
              </div>
            ) : (
              <div className="space-y-2">
                {wonOrders.map((o) => (
                  <div
                    key={o.id}
                    className="flex items-center justify-between p-3 rounded-2xl bg-[#faf8f5] border border-[#f0eee9]"
                  >
                    <div>
                      <Link
                        href={`/orders/${o.id}`}
                        className="font-mono text-xs font-semibold text-[#1f4847] hover:underline"
                      >
                        {o.orderNumber}
                      </Link>
                      <div className="text-[11px] text-[#5f6964]">
                        {o.customer.companyName} • {o.serviceSold}
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="font-serif text-xs font-semibold text-[#0f0e0c]">
                        {formatCurrency(o.totalAmount)}
                      </span>
                      <div className="text-[10px] text-[#2d7a4f]">{o.status}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Assigned Projects */}
          <div className="bg-white rounded-3xl p-6 border border-[#e7e1d5] shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-serif text-base font-semibold text-[#0f0e0c] flex items-center gap-2">
                <FolderKanban className="w-4 h-4 text-[#1f4847]" />
                <span>Website Projects ({metrics.projectsCount})</span>
              </h3>
              <Link
                href="/projects"
                className="text-xs font-semibold text-[#1f4847] hover:underline"
              >
                All Projects
              </Link>
            </div>

            {assignedProjects.length === 0 ? (
              <div className="py-6 text-center text-xs text-[#708078]">
                No projects assigned to this employee.
              </div>
            ) : (
              <div className="space-y-2">
                {assignedProjects.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between p-3 rounded-2xl bg-[#faf8f5] border border-[#f0eee9]"
                  >
                    <div>
                      <Link
                        href={`/projects/${p.id}`}
                        className="font-semibold text-xs text-[#0f0e0c] hover:text-[#1f4847] hover:underline"
                      >
                        {p.title}
                      </Link>
                      <div className="text-[11px] text-[#5f6964]">
                        {p.customer?.companyName || "Client Project"} • {p.projectNumber}
                      </div>
                    </div>
                    <Badge className="bg-white text-[#5f6964] border-[#dcd5c7] text-[10px]">
                      {p.status}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Outstanding Tasks */}
          <div className="bg-white rounded-3xl p-6 border border-[#e7e1d5] shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-serif text-base font-semibold text-[#0f0e0c] flex items-center gap-2">
                <CheckSquare className="w-4 h-4 text-[#ba7528]" />
                <span>Tasks Assigned ({outstandingTasks.length})</span>
              </h3>
            </div>

            {outstandingTasks.length === 0 ? (
              <div className="py-6 text-center text-xs text-[#708078]">
                No outstanding tasks assigned to this employee.
              </div>
            ) : (
              <div className="space-y-2">
                {outstandingTasks.map((t) => (
                  <div
                    key={t.id}
                    className="p-3 rounded-2xl bg-[#faf8f5] border border-[#f0eee9]"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-semibold text-xs text-[#0f0e0c]">
                        {t.title}
                      </span>
                      <span className="text-[10px] text-[#ba7528] font-medium shrink-0 flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        Due {formatShortDate(t.dueDate)}
                      </span>
                    </div>
                    {t.sale && (
                      <div className="text-[11px] text-[#708078] mt-1">
                        Deal: {t.sale.title}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 5. Recent Activity & Audit Trail */}
      <div className="bg-white rounded-3xl p-6 lg:p-7 border border-[#e7e1d5] shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-serif text-base font-semibold text-[#0f0e0c] flex items-center gap-2">
            <History className="w-4 h-4 text-[#1f4847]" />
            <span>Recent Activity Audit Trail</span>
          </h3>
          <Link
            href="/audit-logs"
            className="text-xs font-semibold text-[#1f4847] hover:underline"
          >
            Full Audit Logs
          </Link>
        </div>

        {recentAuditLogs.length === 0 ? (
          <div className="py-6 text-center text-xs text-[#708078]">
            No recent activity recorded for this employee.
          </div>
        ) : (
          <div className="space-y-2.5">
            {recentAuditLogs.map((log) => (
              <div
                key={log.id}
                className="flex items-start justify-between p-3 rounded-2xl bg-[#faf8f5] border border-[#f0eee9] text-xs"
              >
                <div>
                  <div className="font-medium text-[#0f0e0c]">
                    {log.details}
                  </div>
                  <div className="text-[10px] text-[#708078] mt-0.5">
                    Action: {log.action} • Entity: {log.entityType} ({log.entityId})
                  </div>
                </div>
                <span className="text-[10px] text-[#8a9992] shrink-0 ml-4">
                  {formatDate(log.createdAt)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
