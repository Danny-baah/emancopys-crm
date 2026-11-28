import { Suspense } from "react";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth-utils";
import { getLeads, getActiveTeamMembers } from "@/actions/leads";
import { LeadFilters } from "@/components/leads/lead-filters";
import { LeadTable } from "@/components/leads/lead-table";
import { Role, SalesStatus } from "@/lib/generated/prisma/enums";
import {
  Users,
  Target,
  DollarSign,
  TrendingUp,
  ArrowUpRight,
} from "lucide-react";

interface LeadsPageProps {
  searchParams: Promise<{
    search?: string;
    page?: string;
    status?: string;
    assignedToId?: string;
  }>;
}

export default async function LeadsPage({ searchParams }: LeadsPageProps) {
  const user = await requireAuth();
  const isAdmin = user.role === Role.ADMIN;
  const resolvedParams = await searchParams;

  const search = resolvedParams.search || "";
  const page = Math.max(1, parseInt(resolvedParams.page || "1", 10));
  const status = resolvedParams.status || "ALL";
  const assignedToId = resolvedParams.assignedToId || "";

  // Base scope
  const userScope = isAdmin
    ? {}
    : { OR: [{ assignedToId: user.id }, { createdById: user.id }] };

  // Fetch counts, aggregations, and leads list concurrently
  const [
    totalAllCount,
    newCount,
    contactedCount,
    qualifiedCount,
    proposalCount,
    wonCount,
    lostCount,
    pipelineSum,
    leadsData,
    activeEmployees,
  ] = await Promise.all([
    prisma.lead.count({ where: userScope }),
    prisma.lead.count({ where: { ...userScope, status: SalesStatus.NEW_LEAD } }),
    prisma.lead.count({ where: { ...userScope, status: SalesStatus.FIRST_CONTACT_MADE } }),
    prisma.lead.count({ where: { ...userScope, status: SalesStatus.DECISION_MAKER_REACHED } }),
    prisma.lead.count({ where: { ...userScope, status: SalesStatus.QUOTATION_SENT } }),
    prisma.lead.count({ where: { ...userScope, status: SalesStatus.DEAL_WON } }),
    prisma.lead.count({ where: { ...userScope, status: SalesStatus.DEAL_LOST } }),
    prisma.lead.aggregate({
      where: {
        ...userScope,
        status: {
          in: [
            SalesStatus.NEW_LEAD,
            SalesStatus.RESEARCHED,
            SalesStatus.FIRST_CONTACT_MADE,
            SalesStatus.DECISION_MAKER_REACHED,
            SalesStatus.INTERESTED,
            SalesStatus.QUOTATION_CREATED,
            SalesStatus.QUOTATION_SENT,
            SalesStatus.FOLLOW_UP_REQUIRED,
          ],
        },
      },
      _sum: { estimatedValue: true },
    }),
    getLeads({
      search,
      status,
      page,
      limit: 10,
      assignedToId,
    }),
    isAdmin ? getActiveTeamMembers() : Promise.resolve([]),
  ]);

  const totalPipelineValue = pipelineSum._sum.estimatedValue || 0;

  function formatCurrency(val: number) {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }).format(val);
  }

  return (
    <div className="space-y-8">
      {/* 1. Page Header */}
      <div>
        <h1 className="font-serif text-3xl lg:text-4xl font-normal text-[#13231c] tracking-tight">
          Leads Management
        </h1>
        <p className="text-sm text-[#708078] mt-1.5 font-normal">
          Capture, qualify, and convert new business opportunities across your team.
        </p>
      </div>

      {/* 2. Top Stats Cards (4 Distinct Visual Styles) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* Card 1: Total Leads (Obsidian & Teal) */}
        <div className="relative overflow-hidden rounded-[26px] bg-[#0f1413] text-white p-6 shadow-sm border border-[#1a2321] flex flex-col justify-between min-h-[160px]">
          <div className="relative z-10">
            <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-[#4a8b87]">
              <Users className="w-5 h-5" />
            </div>
            <div className="text-xs font-medium text-[#9ca3af] mt-3">
              Total Pipeline Leads
            </div>
            <div className="font-serif text-3xl lg:text-4xl font-normal text-white mt-1">
              {totalAllCount}
            </div>
          </div>

          <div className="relative z-10 text-xs text-[#4a8b87] font-medium flex items-center gap-1 mt-3">
            <ArrowUpRight className="w-3.5 h-3.5" />
            <span>Active opportunity pool</span>
          </div>
        </div>

        {/* Card 2: Active Pipeline Value (Agency Teal Tint) */}
        <div className="rounded-[26px] bg-[#eef5f4] border border-[#cbe2df] p-6 shadow-2xs flex flex-col justify-between min-h-[160px]">
          <div>
            <div className="w-10 h-10 rounded-xl bg-[#dceceb] border border-[#badcd8] flex items-center justify-center text-[#1f4847]">
              <DollarSign className="w-5 h-5" />
            </div>
            <div className="text-xs font-medium text-[#4a6360] mt-3">
              Pipeline Value
            </div>
            <div className="font-serif text-2xl lg:text-3xl font-normal text-[#0f0e0c] mt-1">
              {formatCurrency(totalPipelineValue)}
            </div>
          </div>
          <div className="text-xs text-[#1f4847] font-medium flex items-center gap-1 mt-3">
            <ArrowUpRight className="w-3.5 h-3.5" />
            <span>{qualifiedCount + proposalCount} in active proposals</span>
          </div>
        </div>

        {/* Card 3: New Opportunities (Pastel Sage Green) */}
        <div className="rounded-[26px] bg-[#f0f7f3] border border-[#d6ebd9] p-6 shadow-2xs flex flex-col justify-between min-h-[160px]">
          <div>
            <div className="w-10 h-10 rounded-xl bg-[#e0f1e7] border border-[#cbe4d5] flex items-center justify-center text-[#377b58]">
              <Target className="w-5 h-5" />
            </div>
            <div className="text-xs font-medium text-[#505f58] mt-3">
              New Opportunities
            </div>
            <div className="font-serif text-3xl lg:text-4xl font-normal text-[#0f0e0c] mt-1">
              {newCount}
            </div>
          </div>
          <div className="text-xs text-[#708078] font-normal mt-3">
            Awaiting discovery &amp; outreach
          </div>
        </div>

        {/* Card 4: Converted Clients (Warm Sand) */}
        <div className="rounded-[26px] bg-[#faf6f0] border border-[#ebdccb] p-6 shadow-2xs flex flex-col justify-between min-h-[160px]">
          <div>
            <div className="w-10 h-10 rounded-xl bg-[#f9ebd7] border border-[#f5dfbf] flex items-center justify-center text-[#ba7528]">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div className="text-xs font-medium text-[#505f58] mt-3">
              Converted Deals
            </div>
            <div className="font-serif text-3xl lg:text-4xl font-normal text-[#13231c] mt-1">
              {wonCount}
            </div>
          </div>
          <div className="text-xs text-[#708078] font-normal mt-3">
            Successfully won clients
          </div>
        </div>
      </div>

      {/* 3. Filter Bar & Tabs */}
      <Suspense fallback={<div className="h-12 bg-white rounded-2xl animate-pulse" />}>
        <LeadFilters
          initialSearch={search}
          currentStatus={status}
          counts={{
            all: totalAllCount,
            new: newCount,
            contacted: contactedCount,
            qualified: qualifiedCount,
            proposal: proposalCount,
            won: wonCount,
            lost: lostCount,
          }}
        />
      </Suspense>

      {/* 4. Leads Table */}
      <LeadTable
        leads={leadsData.leads}
        totalCount={leadsData.totalCount}
        currentPage={leadsData.currentPage}
        totalPages={leadsData.totalPages}
        currentUserId={user.id}
        isAdmin={isAdmin}
        activeEmployees={activeEmployees}
      />
    </div>
  );
}
