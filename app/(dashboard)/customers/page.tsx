import { Suspense } from "react";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth-utils";
import { getCustomers } from "@/actions/customers";
import { CustomerFilters } from "@/components/customers/customer-filters";
import { CustomerTable } from "@/components/customers/customer-table";
import { Role } from "@/lib/generated/prisma/enums";
import {
  Users,
  Building2,
  Archive,
  ArrowUpRight,
  ArrowDownRight,
  UserCheck,
} from "lucide-react";

interface CustomersPageProps {
  searchParams: Promise<{
    search?: string;
    page?: string;
    archived?: string;
    tab?: string;
    industry?: string;
    assignedToId?: string;
    sortBy?: string;
    sortOrder?: string;
  }>;
}

export default async function CustomersPage({ searchParams }: CustomersPageProps) {
  const user = await requireAuth();
  const isAdmin = user.role === Role.ADMIN;
  const resolvedParams = await searchParams;

  const search = resolvedParams.search || "";
  const page = Math.max(1, parseInt(resolvedParams.page || "1", 10));

  const tab = resolvedParams.tab || (resolvedParams.archived === "true" ? "archived" : "all");
  let archivedFilter: boolean | undefined = undefined;
  if (tab === "archived") {
    archivedFilter = true;
  } else if (tab === "active") {
    archivedFilter = false;
  } else {
    archivedFilter = undefined; // "all" shows both active and archived
  }

  const industry = resolvedParams.industry || "";
  const assignedToId = resolvedParams.assignedToId || "";
  const sortBy: "createdAt" | "companyName" | "contactPerson" | "updatedAt" =
    resolvedParams.sortBy === "companyName" ||
    resolvedParams.sortBy === "contactPerson" ||
    resolvedParams.sortBy === "updatedAt"
      ? resolvedParams.sortBy
      : "createdAt";
  const sortOrder: "asc" | "desc" =
    resolvedParams.sortOrder === "asc" ? "asc" : "desc";

  // Base scope for counting
  const userScope = isAdmin
    ? {}
    : { OR: [{ assignedToId: user.id }, { createdById: user.id }] };

  // Fetch counts, industries, team members, and customers
  const [
    totalAllCount,
    activeCount,
    archivedCount,
    myAssignedCount,
    industriesRaw,
    teamMembers,
    customerData,
  ] = await Promise.all([
    prisma.customer.count({ where: userScope }),
    prisma.customer.count({
      where: { ...userScope, archivedAt: null },
    }),
    prisma.customer.count({
      where: { ...userScope, archivedAt: { not: null } },
    }),
    prisma.customer.count({
      where: { assignedToId: user.id, archivedAt: null },
    }),
    prisma.customer.findMany({
      where: { industry: { not: null }, ...userScope },
      select: { industry: true },
      distinct: ["industry"],
    }),
    isAdmin
      ? prisma.user.findMany({
          where: { isActive: true },
          select: { id: true, name: true, email: true },
          orderBy: { name: "asc" },
        })
      : Promise.resolve([]),
    getCustomers({
      search,
      page,
      limit: 10,
      archived: archivedFilter,
      industry,
      assignedToId,
      sortBy,
      sortOrder,
    }),
  ]);

  const industries = Array.from(
    new Set(
      industriesRaw
        .map((c) => c.industry)
        .filter((ind): ind is string => Boolean(ind && ind.trim()))
    )
  ).sort();

  return (
    <div className="space-y-8">
      {/* 1. Page Header */}
      <div>
        <h1 className="font-serif text-3xl lg:text-4xl font-normal text-[#13231c] tracking-tight">
          Customers
        </h1>
        <p className="text-sm text-[#708078] mt-1.5 font-normal">
          Manage your client accounts, assignments and engagement history.
        </p>
      </div>

      {/* 2. Top Stats Cards (4 Distinct Visual Styles) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* Card 1: Total Customers (Obsidian & Teal) */}
        <div className="relative overflow-hidden rounded-[26px] bg-[#0f1413] text-white p-6 shadow-sm border border-[#1a2321] flex flex-col justify-between min-h-[160px]">
          <div className="relative z-10">
            <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-[#4a8b87]">
              <Users className="w-5 h-5" />
            </div>
            <div className="text-xs font-medium text-[#9ca3af] mt-3">
              Total Customers
            </div>
            <div className="font-serif text-3xl lg:text-4xl font-normal text-white mt-1">
              {totalAllCount}
            </div>
          </div>

          <div className="relative z-10 text-xs text-[#4a8b87] font-medium flex items-center gap-1 mt-3">
            <ArrowUpRight className="w-3.5 h-3.5" />
            <span>Active client database</span>
          </div>
        </div>

        {/* Card 2: Active Customers (Agency Teal Tint) */}
        <div className="rounded-[26px] bg-[#eef5f4] border border-[#cbe2df] p-6 shadow-2xs flex flex-col justify-between min-h-[160px]">
          <div>
            <div className="w-10 h-10 rounded-xl bg-[#dceceb] border border-[#badcd8] flex items-center justify-center text-[#1f4847]">
              <Building2 className="w-5 h-5" />
            </div>
            <div className="text-xs font-medium text-[#4a6360] mt-3">
              Active Customers
            </div>
            <div className="font-serif text-3xl lg:text-4xl font-normal text-[#0f0e0c] mt-1">
              {activeCount}
            </div>
          </div>
          <div className="text-xs text-[#1f4847] font-medium flex items-center gap-1 mt-3">
            <ArrowUpRight className="w-3.5 h-3.5" />
            <span>Current client roster</span>
          </div>
        </div>

        {/* Card 3: Archived Customers (Soft Sage) */}
        <div className="rounded-[26px] bg-[#f0f7f3] border border-[#d6ebd9] p-6 shadow-2xs flex flex-col justify-between min-h-[160px]">
          <div>
            <div className="w-10 h-10 rounded-xl bg-[#e0f1e7] border border-[#cbe4d5] flex items-center justify-center text-[#377b58]">
              <Archive className="w-5 h-5" />
            </div>
            <div className="text-xs font-medium text-[#505f58] mt-3">
              Archived Customers
            </div>
            <div className="font-serif text-3xl lg:text-4xl font-normal text-[#0f0e0c] mt-1">
              {archivedCount}
            </div>
          </div>
          <div className="text-xs text-[#71807b] font-medium flex items-center gap-1 mt-3">
            <span>Historical preserved records</span>
          </div>
        </div>

        {/* Card 4: My Assigned (Warm Sand) */}
        <div className="rounded-[26px] bg-[#faf6f0] border border-[#ebdccb] p-6 shadow-2xs flex flex-col justify-between min-h-[160px]">
          <div>
            <div className="w-10 h-10 rounded-xl bg-[#f9ebd7] border border-[#f5dfbf] flex items-center justify-center text-[#ba7528]">
              <UserCheck className="w-5 h-5" />
            </div>
            <div className="text-xs font-medium text-[#505f58] mt-3">
              My Assigned
            </div>
            <div className="font-serif text-3xl lg:text-4xl font-normal text-[#13231c] mt-1">
              {myAssignedCount}
            </div>
          </div>
          <div className="text-xs text-[#708078] font-normal mt-3">
            Customers under your care
          </div>
        </div>
      </div>

      {/* 3. Filter Bar & Tabs */}
      <Suspense fallback={<div className="h-12 bg-white rounded-2xl animate-pulse" />}>
        <CustomerFilters
          initialSearch={search}
          currentTab={tab as "all" | "active" | "archived"}
          currentIndustry={industry}
          currentAssignedToId={assignedToId}
          currentSortBy={sortBy}
          currentSortOrder={sortOrder}
          industries={industries}
          teamMembers={teamMembers}
          counts={{
            all: totalAllCount,
            active: activeCount,
            archived: archivedCount,
          }}
        />
      </Suspense>

      {/* 4. Customer Directory Table */}
      <CustomerTable
        customers={customerData.customers}
        totalCount={customerData.totalCount}
        currentPage={customerData.currentPage}
        totalPages={customerData.totalPages}
        activeSearch={search}
        activeIndustry={industry}
        activeAssignedToId={assignedToId}
      />
    </div>
  );
}