import { requireAuth } from "@/lib/auth-utils";
import { getSales } from "@/actions/sales";
import { prisma } from "@/lib/prisma";
import { SalesFilters } from "@/components/sales/sales-filters";
import { SalesTable } from "@/components/sales/sales-table";
import { Role, SalesStatus } from "@/lib/generated/prisma/enums";
import { TrendingUp, CheckCircle, Clock, AlertCircle } from "lucide-react";

export const metadata = {
  title: "Sales Management | EmanCopys CRM",
  description: "Manage client deals, communications, quotations, and sales pipeline.",
};

interface SalesPageProps {
  searchParams: Promise<{
    search?: string;
    status?: string;
    page?: string;
  }>;
}

export default async function SalesPage({ searchParams }: SalesPageProps) {
  const user = await requireAuth();
  const resolvedSearchParams = await searchParams;

  const search = resolvedSearchParams.search || "";
  const status = resolvedSearchParams.status || "";
  const page = Number(resolvedSearchParams.page) || 1;

  const userScope =
    user.role === Role.ADMIN
      ? {}
      : { OR: [{ assignedToId: user.id }, { createdById: user.id }] };

  // Fetch metrics & deals concurrently
  const [
    totalDeals,
    wonDeals,
    followUpDeals,
    pipelineAgg,
    salesData,
  ] = await Promise.all([
    prisma.sale.count({ where: userScope }),
    prisma.sale.count({ where: { ...userScope, status: SalesStatus.DEAL_WON } }),
    prisma.sale.count({
      where: { ...userScope, status: SalesStatus.FOLLOW_UP_REQUIRED },
    }),
    prisma.sale.aggregate({
      where: {
        ...userScope,
        status: { notIn: [SalesStatus.DEAL_WON, SalesStatus.DEAL_LOST] },
      },
      _sum: { estimatedValue: true },
    }),
    getSales({ search, status, page, limit: 10 }),
  ]);

  const pipelineValue = pipelineAgg._sum.estimatedValue || 0;

  return (
    <div className="space-y-6">
      {/* Page Title & Subtitle */}
      <div>
        <h1 className="font-serif text-2xl lg:text-3xl font-medium text-[#182922]">
          Sales Management
        </h1>
        <p className="text-xs lg:text-sm text-[#708078] mt-1">
          Track deals across the 10 sales milestones, log client communications, and convert opportunities into orders.
        </p>
      </div>

      {/* 4 Metric Cards matching EmanCopys visual identity */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Total Deals */}
        <div className="p-5 rounded-2xl bg-[#0f1413] text-white border border-[#1a2321] shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#9ca3af]">Active Pipeline</span>
            <div className="w-8 h-8 rounded-xl bg-white/10 flex items-center justify-center text-[#4a8b87]">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="font-serif text-3xl font-bold">{totalDeals}</div>
            <div className="text-[11px] text-[#9ca3af] mt-1">Opportunities tracked</div>
          </div>
        </div>

        {/* Card 2: Pipeline Value */}
        <div className="p-5 rounded-2xl bg-[#eef5f4] border border-[#cbe2df] shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#1f4847]">Pipeline Value</span>
            <div className="w-8 h-8 rounded-xl bg-[#dceceb] flex items-center justify-center text-[#1f4847]">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="font-serif text-2xl font-bold text-[#0f0e0c]">
              GHS {pipelineValue.toLocaleString(undefined, { minimumFractionDigits: 0 })}
            </div>
            <div className="text-[11px] text-[#5f706b] mt-1">In active progression</div>
          </div>
        </div>

        {/* Card 3: Deals Won */}
        <div className="p-5 rounded-2xl bg-[#f0f7f3] border border-[#d6ebd9] shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#2d7a4f]">Won Deals</span>
            <div className="w-8 h-8 rounded-xl bg-[#e0f1e7] flex items-center justify-center text-[#2d7a4f]">
              <CheckCircle className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="font-serif text-3xl font-bold text-[#0f0e0c]">{wonDeals}</div>
            <div className="text-[11px] text-[#556660] mt-1">Converted to orders</div>
          </div>
        </div>

        {/* Card 4: Follow-Ups Required */}
        <div className="p-5 rounded-2xl bg-[#faf6f0] border border-[#ebdccb] shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#96601a]">Follow-Ups</span>
            <div className="w-8 h-8 rounded-xl bg-[#f5ecdd] flex items-center justify-center text-[#96601a]">
              <AlertCircle className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="font-serif text-3xl font-bold text-[#0f0e0c]">
              {followUpDeals}
            </div>
            <div className="text-[11px] text-[#786c5e] mt-1">Action required</div>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <SalesFilters currentStatus={status} currentSearch={search} />

      {/* Sales Data Table */}
      <SalesTable
        sales={salesData.sales}
        totalCount={salesData.totalCount}
        currentPage={salesData.currentPage}
        totalPages={salesData.totalPages}
      />
    </div>
  );
}
