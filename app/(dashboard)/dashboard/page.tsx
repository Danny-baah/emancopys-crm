import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth-utils";
import {
  Role,
  OrderStatus,
  ProjectStatus,
  SalesStatus,
  QuotationStatus,
  ServiceStatus,
} from "@/lib/generated/prisma/enums";
import {
  Users,
  UserPlus,
  FileText,
  Briefcase,
  CheckCircle2,
  XCircle,
  Clock,
  DollarSign,
  CheckSquare,
  ArrowRight,
  Sparkles,
  CreditCard,
} from "lucide-react";
import {
  ClientGrowthChart,
  ClientOverviewChart,
} from "@/components/dashboard/dashboard-charts";
import { Badge } from "@/components/ui/badge";
import { SALES_STATUS_CONFIG } from "@/lib/constants/sales";

export default async function DashboardPage() {
  const user = await requireAuth();
  const isAdmin = user.role === Role.ADMIN;

  // Role visibility clauses
  const customerFilter = isAdmin
    ? { archivedAt: null }
    : { archivedAt: null, OR: [{ assignedToId: user.id }, { createdById: user.id }] };

  const leadFilter = isAdmin
    ? {}
    : { OR: [{ assignedToId: user.id }, { createdById: user.id }] };

  const orderFilter = isAdmin
    ? {}
    : {
        OR: [
          { responsibleEmployeeId: user.id },
          { createdById: user.id },
          { customer: { assignedToId: user.id } },
        ],
      };

  const projectFilter = isAdmin
    ? {}
    : {
        OR: [
          { assignedToId: user.id },
          { createdById: user.id },
          { customer: { assignedToId: user.id } },
        ],
      };

  // 1. Total Customers
  // 2. New Leads
  // 3. Open Quotations
  // 4. Won Orders
  // 5. Lost Orders
  // 6. Ongoing Projects
  // 7. Orders & Payments for Cash Received & Outstanding Balance
  // 8. Recurring MRR
  // 9. Upcoming Tasks
  // 10. Active Employees for Sales Performance
  // Batch 1: Operational metrics counts (lightweight queries)
  const [
    totalCustomers,
    archivedCount,
    newLeadsCount,
    openQuotationsCount,
    wonOrdersCount,
    lostOrdersCount,
    lostSalesCount,
    ongoingProjectsCount,
  ] = await Promise.all([
    // Metric 1: Total active customers
    prisma.customer.count({ where: customerFilter }),
    prisma.customer.count({ where: { archivedAt: { not: null } } }),

    // Metric 2: New leads
    prisma.lead.count({ where: { ...leadFilter, status: SalesStatus.NEW_LEAD } }),

    // Metric 3: Open quotations
    prisma.quotation.count({
      where: {
        status: { in: [QuotationStatus.DRAFT, QuotationStatus.SENT] },
        ...(isAdmin ? {} : { OR: [{ createdById: user.id }, { responsibleEmployeeId: user.id }] }),
      },
    }),

    // Metric 4: Won orders
    prisma.order.count({
      where: {
        ...orderFilter,
        status: { in: [OrderStatus.CONFIRMED, OrderStatus.IN_PRODUCTION, OrderStatus.COMPLETED] },
      },
    }),

    // Metric 5: Lost orders & lost sales deals
    prisma.order.count({
      where: { ...orderFilter, status: OrderStatus.CANCELLED },
    }),
    prisma.sale.count({
      where: {
        status: SalesStatus.DEAL_LOST,
        ...(isAdmin ? {} : { OR: [{ assignedToId: user.id }, { createdById: user.id }] }),
      },
    }),

    // Metric 6: Ongoing projects
    prisma.project.count({
      where: {
        ...projectFilter,
        status: { not: ProjectStatus.PROJECT_COMPLETED },
      },
    }),
  ]);

  // Batch 2: Financial records, tasks, list feeds
  const [
    allOrders,
    paymentsSum,
    soldRecurringServices,
    upcomingTasks,
    activeEmployees,
    myAssignedLeads,
    recentActivities,
  ] = await Promise.all([
    // Metric 7 & 8: Orders with payments for financial calculations
    prisma.order.findMany({
      where: orderFilter,
      select: {
        id: true,
        totalAmount: true,
        status: true,
        paymentStatus: true,
        payments: {
          select: {
            amount: true,
          },
        },
      },
    }),

    // Actual cash received from payments
    prisma.payment.aggregate({
      _sum: { amount: true },
      where: isAdmin
        ? {}
        : {
            order: {
              OR: [
                { responsibleEmployeeId: user.id },
                { createdById: user.id },
                { customer: { assignedToId: user.id } },
              ],
            },
          },
    }),

    // Metric 9: Recurring monthly revenue (MRR) - strictly scoped for non-admins
    prisma.customerService.findMany({
      where: {
        status: ServiceStatus.SOLD,
        isRecurring: true,
        ...(isAdmin
          ? {}
          : {
              customer: {
                OR: [{ assignedToId: user.id }, { createdById: user.id }],
              },
            }),
      },
      select: { agreedPrice: true },
    }),

    // Metric 10: Upcoming tasks
    prisma.saleTask.findMany({
      where: {
        isCompleted: false,
        ...(isAdmin ? {} : { assignedToId: user.id }),
      },
      take: 5,
      orderBy: { dueDate: "asc" },
      include: {
        assignedTo: { select: { name: true, email: true } },
        sale: { select: { id: true, title: true } },
      },
    }),

    // Metric 11: Employee Sales Performance data (Loaded for ADMIN only)
    isAdmin
      ? prisma.user.findMany({
          where: { isActive: true },
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
            assignedLeads: { select: { id: true, status: true } },
            responsibleQuotations: { select: { id: true } },
            responsibleOrders: {
              where: {
                status: {
                  in: [
                    OrderStatus.CONFIRMED,
                    OrderStatus.COMPLETED,
                    OrderStatus.IN_PRODUCTION,
                  ],
                },
              },
              select: { totalAmount: true },
            },
            assignedSaleTasks: {
              where: { isCompleted: false },
              select: { id: true },
            },
          },
          orderBy: { name: "asc" },
        })
      : Promise.resolve([]),

    // Active leads assigned to this employee (for non-admins workbench)
    !isAdmin
      ? prisma.lead.findMany({
          where: {
            assignedToId: user.id,
            status: {
              notIn: [SalesStatus.DEAL_WON, SalesStatus.DEAL_LOST],
            },
          },
          take: 6,
          orderBy: { updatedAt: "desc" },
          select: {
            id: true,
            companyName: true,
            contactPerson: true,
            phone: true,
            email: true,
            status: true,
            estimatedValue: true,
            updatedAt: true,
          },
        })
      : Promise.resolve([]),

    // Recent activity feed - scoped for non-admins
    prisma.customerActivity.findMany({
      where: isAdmin
        ? {}
        : {
            OR: [
              { userId: user.id },
              {
                customer: {
                  OR: [{ assignedToId: user.id }, { createdById: user.id }],
                },
              },
            ],
          },
      take: 4,
      orderBy: { createdAt: "desc" },
      include: {
        customer: { select: { id: true, companyName: true } },
        user: { select: { name: true, email: true } },
      },
    }),
  ]);

  // Financial calculations
  let totalBookedOrderValue = 0;
  let totalOutstandingPayments = 0;

  for (const o of allOrders) {
    const totalAmount = Math.round((o.totalAmount || 0) * 100) / 100;
    const paid = Math.round(
      o.payments.reduce((sum, p) => sum + p.amount, 0) * 100
    ) / 100;
    const outstanding = Math.round(Math.max(0, totalAmount - paid) * 100) / 100;

    if (
      o.status === OrderStatus.CONFIRMED ||
      o.status === OrderStatus.COMPLETED ||
      o.status === OrderStatus.IN_PRODUCTION
    ) {
      totalBookedOrderValue += totalAmount;
    }
    totalOutstandingPayments += outstanding;
  }

  const totalCashReceived = Math.round((paymentsSum._sum.amount || 0) * 100) / 100;
  const recurringMRR = Math.round(
    soldRecurringServices.reduce((sum, s) => sum + (s.agreedPrice || 0), 0) * 100
  ) / 100;

  const totalLostCount = lostOrdersCount + lostSalesCount;

  function formatCurrency(val: number) {
    return `€${val.toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }

  function formatDate(d: Date | string) {
    return new Intl.DateTimeFormat("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).format(new Date(d));
  }

  // Greeting
  const currentHour = new Date().getHours();
  const greeting =
    currentHour < 12
      ? "Good morning"
      : currentHour < 17
      ? "Good afternoon"
      : "Good evening";

  return (
    <div className="space-y-8">
      {/* 1. Header Greeting */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl lg:text-4xl font-normal text-[#13231c] tracking-tight">
            {greeting}, {user.name || (isAdmin ? "EmanCopys Admin" : "Team Member")} 👋
          </h1>
          <p className="text-sm text-[#677770] mt-1.5 font-normal">
            {isAdmin
              ? "Company performance overview across clients, sales, production, payments, and recurring revenue."
              : "Personal workspace overview across your assigned leads, quotations, active orders, and tasks."}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {isAdmin ? (
            <>
              <Link
                href="/payments"
                className="px-3.5 py-2 rounded-2xl bg-white border border-[#e7e1d5] text-xs font-semibold text-[#0f0e0c] hover:bg-[#faf6f0] transition-all shadow-2xs flex items-center gap-1.5"
              >
                <CreditCard className="w-4 h-4 text-[#1f4847]" />
                <span>Payments Hub</span>
              </Link>
              <Link
                href="/services"
                className="px-3.5 py-2 rounded-2xl bg-[#0f0e0c] text-white text-xs font-semibold hover:bg-[#1f4847] transition-all shadow-2xs flex items-center gap-1.5"
              >
                <Sparkles className="w-4 h-4 text-[#4a8b87]" />
                <span>MRR & Retainers</span>
              </Link>
            </>
          ) : (
            <>
              <Link
                href="/leads"
                className="px-3.5 py-2 rounded-2xl bg-white border border-[#e7e1d5] text-xs font-semibold text-[#0f0e0c] hover:bg-[#faf6f0] transition-all shadow-2xs flex items-center gap-1.5"
              >
                <UserPlus className="w-4 h-4 text-[#1f4847]" />
                <span>My Assigned Leads</span>
              </Link>
              <Link
                href="/leads/new"
                className="px-3.5 py-2 rounded-2xl bg-[#0f0e0c] text-white text-xs font-semibold hover:bg-[#1f4847] transition-all shadow-2xs flex items-center gap-1.5"
              >
                <Sparkles className="w-4 h-4 text-[#4a8b87]" />
                <span>Create Lead</span>
              </Link>
            </>
          )}
        </div>
      </div>

      {/* 2. Top Tier Financial & Workload Cards (4 Distinct Visual Cards) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* Metric 8: Booked Order Revenue (Obsidian & Teal Theme) */}
        <div className="relative overflow-hidden rounded-[26px] bg-[#0f1413] text-white p-6 shadow-sm border border-[#1a2321] flex flex-col justify-between min-h-[160px]">
          <div className="relative z-10">
            <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-[#4a8b87]">
              <DollarSign className="w-5 h-5" />
            </div>
            <div className="text-xs font-medium text-[#9ca3af] mt-3">
              {isAdmin ? "8. Booked Order Value" : "8. My Booked Orders"}
            </div>
            <div className="font-serif text-3xl font-normal text-white mt-1">
              {formatCurrency(totalBookedOrderValue)}
            </div>
          </div>

          <div className="relative z-10 text-xs text-[#9ca3af] font-medium flex items-center gap-1 mt-2">
            <span>
              {isAdmin
                ? `Cash collected: ${formatCurrency(totalCashReceived)}`
                : `My collections: ${formatCurrency(totalCashReceived)}`}
            </span>
          </div>
        </div>

        {/* Metric 9: Recurring Monthly Revenue (EmanCopys Teal Theme) */}
        <div className="rounded-[26px] bg-[#eef5f4] border border-[#cbe2df] p-6 shadow-2xs flex flex-col justify-between min-h-[160px]">
          <div>
            <div className="w-10 h-10 rounded-xl bg-[#dceceb] border border-[#badcd8] flex items-center justify-center text-[#1f4847]">
              <Sparkles className="w-5 h-5" />
            </div>
            <div className="text-xs font-medium text-[#4a6360] mt-3">
              {isAdmin ? "9. Recurring Revenue (MRR)" : "9. My Active Retainers"}
            </div>
            <div className="font-serif text-3xl font-normal text-[#0f0e0c] mt-1">
              {formatCurrency(recurringMRR)}
              <span className="text-xs font-sans text-[#5f706b] font-normal">/mo</span>
            </div>
          </div>
          <div className="text-xs text-[#1f4847] font-medium flex items-center gap-1 mt-2">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>
              {soldRecurringServices.length}{" "}
              {isAdmin ? "active service agreements" : "assigned client agreements"}
            </span>
          </div>
        </div>

        {/* Metric 7: Outstanding Payments (Warm Sand Theme) */}
        <div className="rounded-[26px] bg-[#faf6f0] border border-[#ebdccb] p-6 shadow-2xs flex flex-col justify-between min-h-[160px]">
          <div>
            <div className="w-10 h-10 rounded-xl bg-[#f5ecdd] border border-[#e8d6be] flex items-center justify-center text-[#96601a]">
              <Clock className="w-5 h-5" />
            </div>
            <div className="text-xs font-medium text-[#6b6052] mt-3">
              {isAdmin ? "7. Outstanding Payments" : "7. My Account Balances"}
            </div>
            <div className="font-serif text-3xl font-normal text-[#96601a] mt-1">
              {formatCurrency(totalOutstandingPayments)}
            </div>
          </div>
          <div className="text-xs text-[#786c5e] font-normal mt-2">
            {isAdmin
              ? "Unpaid balance across client orders"
              : "Unpaid balance on your assigned orders"}
          </div>
        </div>

        {/* Metric 1: Total Active Customers (White & Warm Cream) */}
        <div className="rounded-[26px] bg-white border border-[#e7e1d5] p-6 shadow-2xs flex flex-col justify-between min-h-[160px]">
          <div>
            <div className="w-10 h-10 rounded-xl bg-[#eef5f4] border border-[#d0e4e2] flex items-center justify-center text-[#1f4847]">
              <Users className="w-5 h-5" />
            </div>
            <div className="text-xs font-medium text-[#5f6964] mt-3">
              {isAdmin ? "1. Total Active Clients" : "1. My Assigned Clients"}
            </div>
            <div className="font-serif text-3xl font-normal text-[#0f0e0c] mt-1">
              {totalCustomers}
            </div>
          </div>
          <div className="text-xs text-[#71807b] font-normal mt-2">
            {isAdmin
              ? `${archivedCount} archived clients preserved`
              : "Active accounts assigned to your care"}
          </div>
        </div>
      </div>

      {/* 3. Pipeline & Operations Operational Row (Metrics 2, 3, 4, 5, 6) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
        {/* Metric 2: New Leads */}
        <Link
          href="/leads?status=NEW"
          className="p-5 rounded-2xl bg-white border border-[#e8ecea] hover:border-[#1f4847] transition-all shadow-xs group"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[#708078] uppercase tracking-wider">
              2. New Leads
            </span>
            <UserPlus className="w-4 h-4 text-[#8aa9a1] group-hover:text-[#1f4847] transition-colors" />
          </div>
          <span className="font-serif text-3xl font-semibold text-[#182922] mt-2 block">
            {newLeadsCount}
          </span>
          <span className="text-[10px] text-[#8aa9a1] mt-0.5 block">
            Incoming opportunities
          </span>
        </Link>

        {/* Metric 3: Open Quotations */}
        <Link
          href="/quotations"
          className="p-5 rounded-2xl bg-white border border-[#e8ecea] hover:border-[#1f4847] transition-all shadow-xs group"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[#708078] uppercase tracking-wider">
              3. Open Quotes
            </span>
            <FileText className="w-4 h-4 text-[#8aa9a1] group-hover:text-[#1f4847] transition-colors" />
          </div>
          <span className="font-serif text-3xl font-semibold text-[#182922] mt-2 block">
            {openQuotationsCount}
          </span>
          <span className="text-[10px] text-[#8aa9a1] mt-0.5 block">
            Draft or Sent to clients
          </span>
        </Link>

        {/* Metric 4: Won Orders */}
        <Link
          href="/orders"
          className="p-5 rounded-2xl bg-white border border-[#e8ecea] hover:border-[#1f4847] transition-all shadow-xs group"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[#2d7a4f] uppercase tracking-wider">
              4. Won Orders
            </span>
            <CheckCircle2 className="w-4 h-4 text-[#2d7a4f]" />
          </div>
          <span className="font-serif text-3xl font-semibold text-[#2d7a4f] mt-2 block">
            {wonOrdersCount}
          </span>
          <span className="text-[10px] text-[#2d7a4f] mt-0.5 block">
            Confirmed contracts
          </span>
        </Link>

        {/* Metric 5: Lost Orders / Deals */}
        <div className="p-5 rounded-2xl bg-white border border-[#e8ecea] shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-red-700 uppercase tracking-wider">
              5. Lost Orders
            </span>
            <XCircle className="w-4 h-4 text-red-600" />
          </div>
          <span className="font-serif text-3xl font-semibold text-red-700 mt-2 block">
            {totalLostCount}
          </span>
          <span className="text-[10px] text-red-600 mt-0.5 block">
            Cancelled or lost deals
          </span>
        </div>

        {/* Metric 6: Ongoing Projects */}
        <Link
          href="/projects"
          className="col-span-2 sm:col-span-1 p-5 rounded-2xl bg-white border border-[#e8ecea] hover:border-[#1f4847] transition-all shadow-xs group"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[#708078] uppercase tracking-wider">
              6. Projects
            </span>
            <Briefcase className="w-4 h-4 text-[#8aa9a1] group-hover:text-[#1f4847] transition-colors" />
          </div>
          <span className="font-serif text-3xl font-semibold text-[#182922] mt-2 block">
            {ongoingProjectsCount}
          </span>
          <span className="text-[10px] text-[#8aa9a1] mt-0.5 block">
            Websites in production
          </span>
        </Link>
      </div>

      {/* 4. Section 11: Employee Sales Performance Table (Super Admin Only) OR Personal Assigned Leads Workbench (Employee) */}
      {isAdmin ? (
        <div className="bg-white rounded-3xl p-6 lg:p-7 border border-[#e8ecea] shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-[#f0f3f1]">
            <div>
              <h3 className="font-serif text-lg font-semibold text-[#13231c]">
                11. Employee Sales &amp; Pipeline Performance
              </h3>
              <p className="text-xs text-[#708078] mt-0.5">
                Live performance metrics derived directly from real CRM assignments, quotations, won orders, and revenue.
              </p>
            </div>
            <Link
              href="/employees"
              className="text-xs font-semibold text-[#1f4847] hover:underline flex items-center gap-1 self-start sm:self-auto"
            >
              <span>Manage Team</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* Mobile Team Performance Cards (Visible on screens < 768px) */}
          <div className="md:hidden divide-y divide-[#f7faf8]">
            {activeEmployees.map((emp) => {
              const revenue = emp.responsibleOrders.reduce(
                (sum, o) => sum + (o.totalAmount || 0),
                0
              );
              const initials = (emp.name || "EC")
                .split(" ")
                .map((w) => w[0])
                .slice(0, 2)
                .join("")
                .toUpperCase();

              return (
                <div key={emp.id} className="p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-full bg-[#1f4847] text-white text-[10px] font-semibold flex items-center justify-center shrink-0">
                        {initials}
                      </div>
                      <div>
                        <span className="font-semibold text-xs text-[#182922] block">
                          {emp.name}
                        </span>
                        <span className="text-[10px] text-[#8a9992]">
                          {emp.email}
                        </span>
                      </div>
                    </div>
                    {emp.role === Role.ADMIN ? (
                      <Badge className="bg-[#f1edfb] text-[#6d51c7] border-[#ddd4f7] text-[9px] font-medium">
                        Admin
                      </Badge>
                    ) : (
                      <Badge className="bg-[#f0f7f3] text-[#377b58] border-[#d6ebd9] text-[9px] font-medium">
                        Employee
                      </Badge>
                    )}
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-1 border-t border-[#f7faf8] text-center text-xs">
                    <div className="p-2 rounded-xl bg-[#faf8f5]">
                      <div className="text-[10px] text-[#8a9992]">Leads</div>
                      <div className="font-semibold text-[#182922] mt-0.5">{emp.assignedLeads.length}</div>
                    </div>
                    <div className="p-2 rounded-xl bg-[#faf8f5]">
                      <div className="text-[10px] text-[#8a9992]">Orders</div>
                      <div className="font-semibold text-[#2d7a4f] mt-0.5">{emp.responsibleOrders.length}</div>
                    </div>
                    <div className="p-2 rounded-xl bg-[#faf8f5]">
                      <div className="text-[10px] text-[#8a9992]">Revenue</div>
                      <div className="font-semibold text-[#182922] mt-0.5">{formatCurrency(revenue)}</div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Table View (Hidden on mobile) */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-xs">
              <thead>
                <tr className="border-b border-[#f0f3f1] text-[10px] font-semibold tracking-wider text-[#8a9992] uppercase">
                  <th className="pb-3 font-semibold">Team Member</th>
                  <th className="pb-3 font-semibold">Role</th>
                  <th className="pb-3 font-semibold text-center">Leads Assigned</th>
                  <th className="pb-3 font-semibold text-center">Quotes Created</th>
                  <th className="pb-3 font-semibold text-center">Orders Won</th>
                  <th className="pb-3 font-semibold text-right">Revenue Generated</th>
                  <th className="pb-3 font-semibold text-center">Open Tasks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f7faf8]">
                {activeEmployees.map((emp) => {
                  const revenue = emp.responsibleOrders.reduce(
                    (sum, o) => sum + (o.totalAmount || 0),
                    0
                  );
                  const initials = (emp.name || "EC")
                    .split(" ")
                    .map((w) => w[0])
                    .slice(0, 2)
                    .join("")
                    .toUpperCase();

                  return (
                    <tr key={emp.id} className="hover:bg-[#fafbfb] transition-colors">
                      <td className="py-3.5 pr-4">
                        <div className="flex items-center gap-2.5">
                          <div className="w-7 h-7 rounded-full bg-[#1f4847] text-white text-[10px] font-medium flex items-center justify-center shrink-0">
                            {initials}
                          </div>
                          <div>
                            <span className="font-semibold text-xs text-[#182922] block">
                              {emp.name}
                            </span>
                            <span className="text-[10px] text-[#8a9992]">
                              {emp.email}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 pr-4">
                        {emp.role === Role.ADMIN ? (
                          <Badge className="bg-[#f1edfb] text-[#6d51c7] border-[#ddd4f7] text-[9px] font-medium">
                            Admin
                          </Badge>
                        ) : (
                          <Badge className="bg-[#f0f7f3] text-[#377b58] border-[#d6ebd9] text-[9px] font-medium">
                            Employee
                          </Badge>
                        )}
                      </td>

                      <td className="py-3.5 pr-4 text-center font-medium text-[#182922]">
                        {emp.assignedLeads.length}
                      </td>

                      <td className="py-3.5 pr-4 text-center font-medium text-[#182922]">
                        {emp.responsibleQuotations.length}
                      </td>

                      <td className="py-3.5 pr-4 text-center font-semibold text-[#2d7a4f]">
                        {emp.responsibleOrders.length}
                      </td>

                      <td className="py-3.5 pr-4 text-right font-serif font-semibold text-[#182922]">
                        {formatCurrency(revenue)}
                      </td>

                      <td className="py-3.5 text-center">
                        {emp.assignedSaleTasks.length > 0 ? (
                          <span className="px-2 py-0.5 rounded-full bg-[#fbf5ee] text-[#ba7528] text-[10px] font-medium">
                            {emp.assignedSaleTasks.length} pending
                          </span>
                        ) : (
                          <span className="text-[#a0aca6]">0</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Employee Personal Workload & Assigned Leads Workbench */
        <div className="bg-white rounded-3xl p-6 lg:p-7 border border-[#e8ecea] shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-[#f0f3f1]">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-serif text-lg font-semibold text-[#13231c]">
                  My Assigned Leads &amp; Action Items
                </h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#eef5f4] text-[#1f4847] border border-[#cbe2df]">
                  {myAssignedLeads.length} In Progress
                </span>
              </div>
              <p className="text-xs text-[#708078] mt-0.5">
                Opportunities and prospective clients currently assigned to you for discovery, outreach, and proposals.
              </p>
            </div>
            <Link
              href="/leads"
              className="text-xs font-semibold text-[#1f4847] hover:underline flex items-center gap-1 self-start sm:self-auto"
            >
              <span>View All My Leads</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {myAssignedLeads.length === 0 ? (
            <div className="py-10 text-center text-xs text-[#708078] bg-[#faf8f5] rounded-2xl border border-[#f0eee9] p-6">
              <p className="font-semibold text-sm text-[#182922]">No active leads currently assigned to you</p>
              <p className="text-xs text-[#8a9992] mt-1 max-w-md mx-auto">
                You can capture a new lead to begin outreach, or ask an administrator to assign prospective clients to your account.
              </p>
              <div className="mt-4">
                <Link
                  href="/leads/new"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1f4847] text-white text-xs font-semibold hover:bg-[#183938] transition-colors shadow-2xs"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Register New Lead</span>
                </Link>
              </div>
            </div>
          ) : (
            <>
              {/* Mobile Cards for Assigned Leads (Visible on screens < 768px) */}
              <div className="md:hidden divide-y divide-[#f7faf8]">
                {myAssignedLeads.map((lead) => {
                  const statusConfig = SALES_STATUS_CONFIG[lead.status] || {
                    label: lead.status,
                    bg: "bg-[#f4f7f5]",
                    text: "text-[#556660]",
                    border: "border-[#dbe3df]",
                    step: 1,
                  };
                  const initials = (lead.companyName || "LD")
                    .split(" ")
                    .map((w) => w[0])
                    .slice(0, 2)
                    .join("")
                    .toUpperCase();

                  return (
                    <div key={lead.id} className="p-3.5 space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <Link href={`/leads/${lead.id}`} className="flex items-center gap-2.5 group min-w-0">
                          <div className="w-8 h-8 rounded-full bg-[#1f4847] text-white text-[10px] font-semibold flex items-center justify-center shrink-0">
                            {initials}
                          </div>
                          <div className="min-w-0">
                            <span className="font-semibold text-xs text-[#182922] group-hover:text-[#1f4847] transition-colors truncate block">
                              {lead.companyName}
                            </span>
                            <span className="text-[10px] text-[#8a9992] truncate block">
                              {lead.contactPerson}
                            </span>
                          </div>
                        </Link>

                        <span className="font-serif font-bold text-xs text-[#182922] shrink-0">
                          {formatCurrency(lead.estimatedValue || 0)}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#f7faf8]">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold border ${statusConfig.bg} ${statusConfig.text} ${statusConfig.border}`}
                        >
                          <span>{statusConfig.step}.</span> {statusConfig.label}
                        </span>

                        <Link
                          href={`/leads/${lead.id}`}
                          className="inline-flex items-center gap-1 px-3 py-1 rounded-xl border border-[#e1e6e3] hover:border-[#1f4847] bg-white text-xs font-semibold text-[#182922] hover:text-[#1f4847] transition-all shadow-2xs"
                        >
                          <span>Work On Lead</span>
                          <ArrowRight className="w-3 h-3" />
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Desktop Table View (Hidden on mobile) */}
              <div className="hidden md:block overflow-x-auto">
              <table className="w-full min-w-[700px] text-left text-xs">
                <thead>
                  <tr className="border-b border-[#f0f3f1] text-[10px] font-semibold tracking-wider text-[#8a9992] uppercase">
                    <th className="pb-3 font-semibold">Lead / Organization</th>
                    <th className="pb-3 font-semibold">Contact Person</th>
                    <th className="pb-3 font-semibold">Pipeline Stage</th>
                    <th className="pb-3 font-semibold">Est. Deal Value</th>
                    <th className="pb-3 font-semibold">Last Updated</th>
                    <th className="pb-3 font-semibold text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f7faf8]">
                  {myAssignedLeads.map((lead) => {
                    const statusConfig = SALES_STATUS_CONFIG[lead.status] || {
                      label: lead.status,
                      bg: "bg-[#f4f7f5]",
                      text: "text-[#556660]",
                      border: "border-[#dbe3df]",
                      step: 1,
                    };
                    const initials = (lead.companyName || "LD")
                      .split(" ")
                      .map((w) => w[0])
                      .slice(0, 2)
                      .join("")
                      .toUpperCase();

                    return (
                      <tr key={lead.id} className="hover:bg-[#fafbfb] transition-colors">
                        <td className="py-3.5 pr-4">
                          <Link href={`/leads/${lead.id}`} className="flex items-center gap-2.5 group">
                            <div className="w-8 h-8 rounded-full bg-[#1f4847] text-white text-[10px] font-semibold flex items-center justify-center shrink-0">
                              {initials}
                            </div>
                            <div>
                              <span className="font-semibold text-xs text-[#182922] group-hover:text-[#1f4847] transition-colors block">
                                {lead.companyName}
                              </span>
                              <span className="text-[10px] text-[#8a9992]">
                                {lead.email || lead.phone || "No direct contact"}
                              </span>
                            </div>
                          </Link>
                        </td>

                        <td className="py-3.5 pr-4 text-[#2c3d36] font-medium">
                          {lead.contactPerson}
                        </td>

                        <td className="py-3.5 pr-4">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold border ${statusConfig.bg} ${statusConfig.text} ${statusConfig.border}`}
                          >
                            <span>{statusConfig.step}.</span> {statusConfig.label}
                          </span>
                        </td>

                        <td className="py-3.5 pr-4 font-semibold text-[#182922]">
                          {formatCurrency(lead.estimatedValue || 0)}
                        </td>

                        <td className="py-3.5 pr-4 text-[#8a9992] text-[11px]">
                          {formatDate(lead.updatedAt)}
                        </td>

                        <td className="py-3.5 text-right">
                          <Link
                            href={`/leads/${lead.id}`}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-[#e1e6e3] hover:border-[#1f4847] bg-white text-xs font-semibold text-[#182922] hover:text-[#1f4847] transition-all shadow-2xs"
                          >
                            <span>Work On Lead</span>
                            <ArrowRight className="w-3 h-3" />
                          </Link>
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
      )}

      {/* 5. Middle Section: Growth Analytics & Upcoming Tasks (Metric 10) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8">
          <ClientGrowthChart />
        </div>

        {/* Metric 10: Upcoming Tasks Card */}
        <div className="lg:col-span-4 bg-white rounded-3xl p-6 border border-[#e8ecea] shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-serif text-base font-semibold text-[#182922] flex items-center gap-2">
                <CheckSquare className="w-4 h-4 text-[#ba7528]" />
                <span>10. Upcoming Tasks</span>
              </h3>
              <span className="text-[11px] font-semibold text-[#ba7528]">
                {upcomingTasks.length} pending
              </span>
            </div>

            {upcomingTasks.length === 0 ? (
              <div className="py-12 text-center text-xs text-[#708078]">
                No pending tasks with upcoming due dates.
              </div>
            ) : (
              <div className="space-y-3">
                {upcomingTasks.map((t) => (
                  <div
                    key={t.id}
                    className="p-3 rounded-2xl bg-[#faf8f5] border border-[#f0eee9]"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-medium text-xs text-[#182922]">
                        {t.title}
                      </span>
                      <span className="text-[10px] text-[#ba7528] font-medium shrink-0">
                        {formatDate(t.dueDate)}
                      </span>
                    </div>
                    {t.sale && (
                      <div className="text-[11px] text-[#708078] mt-1">
                        Deal: {t.sale.title}
                      </div>
                    )}
                    <div className="text-[10px] text-[#8a9992] mt-0.5">
                      Assigned to: {t.assignedTo?.name || "Unassigned"}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <Link
            href="/sales"
            className="text-xs font-semibold text-[#1f4847] hover:underline pt-3 border-t border-[#f0f3f1] flex items-center justify-between mt-4"
          >
            <span>View Deal Tasks</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* 6. Bottom Feeds: Client Overview Chart & Recent Engagements */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-4">
          <ClientOverviewChart
            activeCount={totalCustomers}
            archivedCount={archivedCount}
          />
        </div>

        <div className="lg:col-span-8 bg-white rounded-3xl p-6 lg:p-7 border border-[#e8ecea] shadow-xs">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="font-serif text-lg font-semibold text-[#13231c]">
                Recent Client Engagements
              </h3>
              <p className="text-xs text-[#708078] mt-0.5">
                Latest client touchpoints logged across calls, meetings, and conversations.
              </p>
            </div>
            <Link
              href="/customers"
              className="text-xs font-semibold text-[#c86e75] hover:text-[#9e4951] flex items-center gap-1 transition-colors"
            >
              <span>All Clients</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {recentActivities.length === 0 ? (
            <div className="py-8 text-center text-xs text-[#708078]">
              No activities logged yet.
            </div>
          ) : (
            <div className="space-y-3">
              {recentActivities.map((act) => (
                <div
                  key={act.id}
                  className="flex items-start justify-between p-3.5 rounded-2xl bg-[#faf8f5] border border-[#f0eee9]"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-xs text-[#182922]">
                        {act.title}
                      </span>
                      <Badge className="bg-white border-[#e1e6e3] text-[#505f58] text-[9px] uppercase">
                        {act.activityType}
                      </Badge>
                    </div>
                    <p className="text-xs text-[#708078] mt-1 line-clamp-1">
                      {act.description || `Engagement with ${act.customer.companyName}`}
                    </p>
                    <div className="text-[10px] text-[#8a9992] mt-0.5">
                      {act.customer.companyName} &bull; by {act.user.name || act.user.email}
                    </div>
                  </div>
                  <span className="text-[10px] text-[#8a9992] font-medium shrink-0 ml-3">
                    {formatDate(act.createdAt)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
