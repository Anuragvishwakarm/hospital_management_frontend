"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuthStore } from "@/store/auth";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard, Users, CalendarDays, Receipt,
  Pill, FlaskConical, BedDouble, LogOut, Hospital,
  ShieldCheck, BarChart3, Stethoscope, Images, X,
} from "lucide-react";
import toast from "react-hot-toast";

const NAV_ITEMS = [
  { href: "/dashboard",               label: "Dashboard",    icon: LayoutDashboard, section: "Workspace",      roles: ["admin","doctor","receptionist","accountant"] },
  { href: "/dashboard/analytics",     label: "Analytics",    icon: BarChart3,       section: "Workspace",      roles: ["admin","accountant"] },
  { href: "/dashboard/patients",      label: "Patients",     icon: Users,           section: "Patient Care",   roles: ["admin","receptionist","doctor"] },
  { href: "/dashboard/appointments",  label: "Appointments", icon: CalendarDays,    section: "Patient Care",   roles: ["admin","doctor","receptionist"] },
  { href: "/dashboard/doctors",       label: "Doctors",      icon: Stethoscope,     section: "Patient Care",   roles: ["admin","receptionist"] },
  { href: "/dashboard/beds",          label: "Beds & Wards", icon: BedDouble,       section: "Patient Care",   roles: ["admin","doctor","receptionist"] },
  { href: "/dashboard/billing",       label: "Billing",      icon: Receipt,         section: "Hospital Units", roles: ["admin","receptionist","accountant"] },
  { href: "/dashboard/pharmacy",      label: "Pharmacy",     icon: Pill,            section: "Hospital Units", roles: ["admin","receptionist","accountant"] },
  { href: "/dashboard/laboratory",    label: "Laboratory",   icon: FlaskConical,    section: "Hospital Units", roles: ["admin","doctor","receptionist"] },
  { href: "/dashboard/staff",         label: "Staff",        icon: ShieldCheck,     section: "Administration", roles: ["admin"] },
  { href: "/dashboard/gallery",       label: "Gallery",      icon: Images,          section: "Administration", roles: ["admin"] },
];

type SidebarProps = {
  mobileOpen: boolean;
  onClose: () => void;
};

export default function Sidebar({ mobileOpen, onClose }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuthStore();

  const handleLogout = () => {
    logout();
    toast.success("Logged out successfully");
    onClose();
    router.push("/auth/login");
  };

  const visibleItems = NAV_ITEMS.filter(
    (item) => !user || item.roles.includes(user.role)
  );

  const sections = Array.from(new Set(visibleItems.map((item) => item.section)));

  return (
    <>
      {mobileOpen && (
        <button
          type="button"
          className="fixed inset-0 z-40 bg-slate-950/55 backdrop-blur-[2px] lg:hidden"
          onClick={onClose}
          aria-label="Close navigation"
        />
      )}

      <aside className={cn(
        "fixed inset-y-0 left-0 z-50 flex h-screen w-[278px] shrink-0 flex-col overflow-hidden border-r border-white/10 bg-[#071a33] text-white shadow-2xl transition-transform duration-300 lg:static lg:z-auto lg:w-[264px] lg:translate-x-0 lg:shadow-none",
        mobileOpen ? "translate-x-0" : "-translate-x-full"
      )}>
      <div className="border-b border-white/10 px-5 py-[18px]">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-cyan-400 shadow-lg shadow-blue-950/30">
              <Hospital size={20} className="text-white" />
            </div>
            <div>
              <p className="text-sm font-extrabold leading-tight tracking-wide text-white">HOSPITANA</p>
              <p className="mt-0.5 text-xs text-slate-400">Sahara Hospital HMS</p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white lg:hidden" aria-label="Close navigation">
            <X size={19} />
          </button>
        </div>
      </div>

      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-5">
        {sections.map((section) => (
          <div key={section}>
            <p className="mb-2 px-3 text-[11px] font-bold uppercase tracking-[0.16em] text-slate-500">{section}</p>
            <div className="space-y-1">
              {visibleItems.filter((item) => item.section === section).map((item) => {
                const active = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href));
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onClose}
                    className={cn("sidebar-link", active && "active")}
                  >
                    <item.icon size={18} className="shrink-0" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-white/10 bg-black/10 p-3">
        {user && (
          <div className="mb-2 flex items-center gap-3 rounded-xl bg-white/[0.06] px-3 py-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-500/20 ring-1 ring-blue-400/30">
              <span className="text-xs font-bold text-blue-200">
                {user.first_name?.[0]}{user.last_name?.[0]}
              </span>
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-white">
                {user.first_name} {user.last_name}
              </p>
              <p className="mt-0.5 text-xs capitalize text-slate-400">{user.role}</p>
            </div>
          </div>
        )}
        <button onClick={handleLogout}
          className="sidebar-link w-full text-rose-300 hover:bg-rose-500/10 hover:text-rose-200">
          <LogOut size={18} />
          <span>Sign out</span>
        </button>
      </div>
      </aside>
    </>
  );
}
