"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  UserPlus,
  TrendingUp,
  FileText,
  Calendar,
  Briefcase,
  CreditCard,
  UserCheck,
  ShieldCheck,
  Sparkles,
  BarChart3,
  Settings,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Role } from "@/lib/generated/prisma/enums";
import { useLanguage } from "@/lib/i18n/language-context";

interface SidebarProps {
  className?: string;
  onClose?: () => void;
  isMobile?: boolean;
  userRole?: Role;
}

export function Sidebar({ className, onClose, isMobile, userRole = Role.ADMIN }: SidebarProps) {
  const pathname = usePathname();
  const { t } = useLanguage();

  const coreNavItems = [
    { name: t.nav.dashboard, href: "/dashboard", icon: LayoutDashboard },
    { name: t.nav.customers, href: "/customers", icon: Users },
    { name: t.nav.leads, href: "/leads", icon: UserPlus },
    { name: t.nav.sales, href: "/sales", icon: TrendingUp },
    { name: t.nav.quotations, href: "/quotations", icon: FileText },
    { name: t.nav.orders, href: "/orders", icon: Calendar },
    { name: t.nav.projects, href: "/projects", icon: Briefcase },
    { name: t.nav.payments, href: "/payments", icon: CreditCard },
    { name: t.nav.services, href: "/services", icon: Sparkles },
    { name: t.nav.settings, href: "/settings", icon: Settings },
  ];

  const adminNavItems = [
    { name: t.nav.employees, href: "/employees", icon: UserCheck },
    { name: t.nav.auditLogs, href: "/audit-logs", icon: ShieldCheck },
  ];

  const upcomingModules = [
    { name: t.nav.advancedReports, icon: BarChart3 },
  ];

  return (
    <aside
      className={cn(
        "relative w-64 lg:w-72 bg-[#0f1413] text-white shrink-0 flex flex-col justify-between overflow-hidden select-none border-r border-[#1a2321]",
        isMobile ? "h-full min-h-screen" : "h-screen sticky top-0",
        className
      )}
    >
      {/* Main Navigation Content */}
      <div className="relative z-10 flex-1 flex flex-col p-6 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {/* Brand Header */}
        <div className="flex items-center justify-between gap-3 mb-8">
          <Link href="/dashboard" className="flex items-center gap-3">
            <Image
              src="/logo.png"
              alt="EmanCopys"
              width={130}
              height={32}
              style={{ width: "auto", height: "auto" }}
              className="h-7 w-auto object-contain brightness-0 invert"
              priority
            />
            <span className="text-[10px] font-semibold tracking-[0.22em] text-[#4a8b87] uppercase border-l border-white/15 pl-2.5">
              CRM
            </span>
          </Link>

          {/* Close button for mobile drawer */}
          {isMobile && onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-2 text-[#9ca3af] hover:text-white rounded-xl hover:bg-white/10 transition-colors cursor-pointer"
              aria-label="Close menu"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Section 1: Core Workspace */}
        <div className="mb-7">
          <div className="px-3 mb-2.5 text-[10px] font-semibold tracking-[0.2em] text-[#6b7c77] uppercase">
            {t.nav.coreWorkspace}
          </div>
          <nav className="space-y-1.5">
            {coreNavItems.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.href === "/dashboard"
                  ? pathname === "/dashboard"
                  : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onClose}
                  className={cn(
                    "flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm transition-all",
                    isActive
                      ? "bg-[#1f4847] text-white font-semibold shadow-xs"
                      : "text-[#9ca3af] hover:text-white hover:bg-white/5 font-medium"
                  )}
                >
                  <Icon
                    className={cn(
                      "h-4 w-4 shrink-0",
                      isActive ? "text-[#7ec4bf]" : "text-[#71807b]"
                    )}
                  />
                  <span>{item.name}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Section 2: Management & Security (Super Admin Only) */}
        {userRole === Role.ADMIN && (
          <div className="mb-7">
            <div className="px-3 mb-2.5 text-[10px] font-semibold tracking-[0.2em] text-[#6b7c77] uppercase">
              {t.nav.managementSecurity}
            </div>
            <nav className="space-y-1.5">
              {adminNavItems.map((item) => {
                const Icon = item.icon;
                const isActive = pathname.startsWith(item.href);

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onClose}
                    className={cn(
                      "flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm transition-all",
                      isActive
                        ? "bg-[#1f4847] text-white font-semibold shadow-xs"
                        : "text-[#9ca3af] hover:text-white hover:bg-white/5 font-medium"
                    )}
                  >
                    <Icon
                      className={cn(
                        "h-4 w-4 shrink-0",
                        isActive ? "text-[#7ec4bf]" : "text-[#71807b]"
                      )}
                    />
                    <span>{item.name}</span>
                  </Link>
                );
              })}
            </nav>
          </div>
        )}

        {/* Section 3: Upcoming Modules */}
        <div className="mb-6">
          <div className="px-3 mb-2.5 text-[10px] font-semibold tracking-[0.2em] text-[#6b7c77] uppercase">
            {t.nav.upcomingModules}
          </div>
          <div className="space-y-1">
            {upcomingModules.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.name}
                  className="flex items-center justify-between px-3.5 py-2 rounded-xl text-sm text-[#5f706b] hover:text-[#9ca3af] transition-colors cursor-default"
                >
                  <div className="flex items-center gap-3">
                    <Icon className="h-4 w-4 shrink-0 text-[#4c5c57]" />
                    <span className="text-xs font-normal">{item.name}</span>
                  </div>
                  <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-[#8a9994]">
                    {t.nav.soon}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Sidebar Footer Branding */}
      <div className="relative z-10 p-6 pt-4 border-t border-white/5">
        <div className="text-xs font-semibold text-white/90">
          EmanCopys CRM
        </div>
        <p className="text-[11px] text-[#71807b] leading-tight mt-1 max-w-[200px]">
          {t.nav.brandSubtitle}
        </p>
      </div>
    </aside>
  );
}
