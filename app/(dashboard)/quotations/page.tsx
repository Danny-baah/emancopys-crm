import { requireAuth } from "@/lib/auth-utils";
import { getQuotations } from "@/actions/quotations";
import { prisma } from "@/lib/prisma";
import { QuotationsTable } from "@/components/quotations/quotations-table";
import { Role, QuotationStatus } from "@/lib/generated/prisma/enums";
import Link from "next/link";
import { FileText, Plus, CheckCircle, Clock } from "lucide-react";

export const metadata = {
  title: "Quotations | EmanCopys CRM",
};

interface QuotationsPageProps {
  searchParams: Promise<{
    search?: string;
    status?: string;
    page?: string;
  }>;
}

export default async function QuotationsPage({ searchParams }: QuotationsPageProps) {
  const user = await requireAuth();
  const resolvedSearchParams = await searchParams;

  const search = resolvedSearchParams.search || "";
  const status = resolvedSearchParams.status || "";
  const page = Number(resolvedSearchParams.page) || 1;

  const userScope =
    user.role === Role.ADMIN
      ? {}
      : {
          OR: [
            { responsibleEmployeeId: user.id },
            { createdById: user.id },
            { customer: { assignedToId: user.id } },
          ],
        };

  const [
    totalCount,
    acceptedCount,
    sentCount,
    quotedTotalAgg,
    quotationsData,
  ] = await Promise.all([
    prisma.quotation.count({ where: userScope }),
    prisma.quotation.count({
      where: { ...userScope, status: QuotationStatus.ACCEPTED },
    }),
    prisma.quotation.count({
      where: { ...userScope, status: QuotationStatus.SENT },
    }),
    prisma.quotation.aggregate({
      where: userScope,
      _sum: { quotationPrice: true },
    }),
    getQuotations({ search, status, page, limit: 10 }),
  ]);

  const totalQuotedValue = quotedTotalAgg._sum.quotationPrice || 0;

  return (
    <div className="space-y-6">
      {/* Title & Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl lg:text-3xl font-medium text-[#182922]">
            Quotations Management
          </h1>
          <p className="text-xs lg:text-sm text-[#708078] mt-1">
            Create, track, and convert client quotations into confirmed production orders.
          </p>
        </div>

        <Link
          href="/quotations/new"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0f0e0c] text-[#f5f1e8] text-xs font-medium hover:bg-[#1f4847] transition-all shadow-xs shrink-0 self-start sm:self-auto"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New Quotation</span>
        </Link>
      </div>

      {/* 4 Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-[#0f1413] text-white border border-[#1a2321] shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#9ca3af]">Total Quotations</span>
            <div className="w-8 h-8 rounded-xl bg-white/10 flex items-center justify-center text-[#4a8b87]">
              <FileText className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="font-serif text-3xl font-bold">{totalCount}</div>
            <div className="text-[11px] text-[#9ca3af] mt-1">Issued commercial offers</div>
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-[#eef5f4] border border-[#cbe2df] shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#1f4847]">Total Quoted Value</span>
            <div className="w-8 h-8 rounded-xl bg-[#dceceb] flex items-center justify-center text-[#1f4847]">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="font-serif text-2xl font-bold text-[#0f0e0c]">
              GHS {totalQuotedValue.toLocaleString()}
            </div>
            <div className="text-[11px] text-[#5f706b] mt-1">Across all issued proposals</div>
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-[#f0f7f3] border border-[#d6ebd9] shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#2d7a4f]">Accepted Quotes</span>
            <div className="w-8 h-8 rounded-xl bg-[#e0f1e7] flex items-center justify-center text-[#2d7a4f]">
              <CheckCircle className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="font-serif text-3xl font-bold text-[#0f0e0c]">
              {acceptedCount}
            </div>
            <div className="text-[11px] text-[#556660] mt-1">Ready for order creation</div>
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-[#faf6f0] border border-[#ebdccb] shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#96601a]">Awaiting Response</span>
            <div className="w-8 h-8 rounded-xl bg-[#f5ecdd] flex items-center justify-center text-[#96601a]">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="font-serif text-3xl font-bold text-[#0f0e0c]">{sentCount}</div>
            <div className="text-[11px] text-[#786c5e] mt-1">Sent to customers</div>
          </div>
        </div>
      </div>

      {/* Table */}
      <QuotationsTable
        quotations={quotationsData.quotations}
        totalCount={quotationsData.totalCount}
        currentPage={quotationsData.currentPage}
        totalPages={quotationsData.totalPages}
      />
    </div>
  );
}
