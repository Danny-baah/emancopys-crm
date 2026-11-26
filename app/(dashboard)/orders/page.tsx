import { requireAuth } from "@/lib/auth-utils";
import { getOrders } from "@/actions/orders";
import { prisma } from "@/lib/prisma";
import { OrdersTable } from "@/components/orders/orders-table";
import { Role } from "@/lib/generated/prisma/enums";
import Link from "next/link";
import { ShoppingBag, Plus, DollarSign, Briefcase, Award } from "lucide-react";

export const metadata = {
  title: "Orders Management | EmanCopys CRM",
};

interface OrdersPageProps {
  searchParams: Promise<{
    search?: string;
    status?: string;
    page?: string;
  }>;
}

export default async function OrdersPage({ searchParams }: OrdersPageProps) {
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
    totalOrders,
    financialAgg,
    activeProjectsCount,
    ordersData,
  ] = await Promise.all([
    prisma.order.count({ where: userScope }),
    prisma.order.aggregate({
      where: userScope,
      _sum: {
        totalAmount: true,
        agreedCommission: true,
      },
    }),
    prisma.project.count({
      where:
        user.role === Role.ADMIN
          ? {}
          : {
              OR: [
                { assignedToId: user.id },
                { createdById: user.id },
                { customer: { assignedToId: user.id } },
              ],
            },
    }),
    getOrders({ search, status, page, limit: 10 }),
  ]);

  const totalRevenue = financialAgg._sum.totalAmount || 0;
  const totalCommission = financialAgg._sum.agreedCommission || 0;

  return (
    <div className="space-y-6">
      {/* Title & Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl lg:text-3xl font-medium text-[#182922]">
            Order Management
          </h1>
          <p className="text-xs lg:text-sm text-[#708078] mt-1">
            Manage confirmed production orders, agreed sales commissions, and track connected website projects.
          </p>
        </div>

        <Link
          href="/orders/new"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0f0e0c] text-[#f5f1e8] text-xs font-medium hover:bg-[#1f4847] transition-all shadow-xs shrink-0 self-start sm:self-auto"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New Order</span>
        </Link>
      </div>

      {/* 4 Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-[#0f1413] text-white border border-[#1a2321] shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#9ca3af]">Confirmed Orders</span>
            <div className="w-8 h-8 rounded-xl bg-white/10 flex items-center justify-center text-[#4a8b87]">
              <ShoppingBag className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="font-serif text-3xl font-bold">{totalOrders}</div>
            <div className="text-[11px] text-[#9ca3af] mt-1">Total closed orders</div>
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-[#eef5f4] border border-[#cbe2df] shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#1f4847]">Total Order Volume</span>
            <div className="w-8 h-8 rounded-xl bg-[#dceceb] flex items-center justify-center text-[#1f4847]">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="font-serif text-2xl font-bold text-[#0f0e0c]">
              GHS {totalRevenue.toLocaleString()}
            </div>
            <div className="text-[11px] text-[#5f706b] mt-1">Contracted sales value</div>
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-[#f0f7f3] border border-[#d6ebd9] shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#2d7a4f]">Agreed Commissions</span>
            <div className="w-8 h-8 rounded-xl bg-[#e0f1e7] flex items-center justify-center text-[#2d7a4f]">
              <Award className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="font-serif text-2xl font-bold text-[#0f0e0c]">
              GHS {totalCommission.toLocaleString()}
            </div>
            <div className="text-[11px] text-[#556660] mt-1">Stored sales commission total</div>
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-[#faf6f0] border border-[#ebdccb] shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#96601a]">Website Projects</span>
            <div className="w-8 h-8 rounded-xl bg-[#f5ecdd] flex items-center justify-center text-[#96601a]">
              <Briefcase className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="font-serif text-3xl font-bold text-[#0f0e0c]">
              {activeProjectsCount}
            </div>
            <div className="text-[11px] text-[#786c5e] mt-1">In website production</div>
          </div>
        </div>
      </div>

      {/* Orders Table */}
      <OrdersTable
        orders={ordersData.orders}
        totalCount={ordersData.totalCount}
        currentPage={ordersData.currentPage}
        totalPages={ordersData.totalPages}
      />
    </div>
  );
}
