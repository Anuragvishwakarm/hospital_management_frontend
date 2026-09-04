"use client";
import { useEffect, useState } from "react";
import { adminAPI, appointmentAPI, bedAPI, billingAPI } from "@/lib/api";
import { useAuthStore } from "@/store/auth";
import { formatCurrency, statusColor } from "@/lib/utils";
import {
  Users, UserCheck, Clock, BedDouble, IndianRupee, AlertCircle,
  Calendar, Stethoscope, FlaskConical, Pill, Receipt, ShieldCheck,
  BarChart3, ArrowRight, TrendingUp, Activity,
} from "lucide-react";
import Link from "next/link";

// Time-aware greeting — IST-friendly split
function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour >= 5  && hour < 12) return "Good morning";
  if (hour >= 12 && hour < 17) return "Good afternoon";
  if (hour >= 17 && hour < 21) return "Good evening";
  return "Working late"; // 9 PM – 5 AM — night shift reality in hospitals
}

function StatCard({ title, value, icon: Icon, color, sub }: any) {
  return (
    <div className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-slate-200/60">
      <span className={`absolute inset-x-0 top-0 h-1 ${color}`} />
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <p className="mt-2 truncate text-2xl font-extrabold tracking-tight text-slate-900">{value}</p>
          {sub && <p className="mt-1 text-xs font-medium text-slate-400">{sub}</p>}
        </div>
        <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${color} shadow-sm`}>
          <Icon size={20} className="text-white" />
        </div>
      </div>
    </div>
  );
}

function ModuleCard({ href, icon: Icon, label, desc, color, count }: any) {
  return (
    <Link href={href}
      className="group flex min-h-[150px] flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-lg hover:shadow-blue-100/60">
      <div className="mb-4 flex items-start justify-between">
        <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${color} shadow-sm`}>
          <Icon size={19} className="text-white" />
        </div>
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-50 text-slate-300 transition group-hover:bg-blue-50 group-hover:text-blue-600">
          <ArrowRight size={15} />
        </span>
      </div>
      <p className="font-bold text-slate-800">{label}</p>
      <p className="mt-1 text-sm leading-5 text-slate-500">{desc}</p>
      {count !== undefined && (
        <p className="mt-auto pt-3 text-xs font-bold text-blue-600">{count}</p>
      )}
    </Link>
  );
}

export default function DashboardPage() {
  const { user } = useAuthStore();
  const [stats, setStats] = useState<any>(null);
  const [todayApts, setTodayApts] = useState<any[]>([]);
  const [occupancy, setOccupancy] = useState<any>(null);
  const [billingStats, setBillingStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const promises: Promise<any>[] = [
          appointmentAPI.today(),
          bedAPI.occupancy(),
        ];
        if (user?.role === "admin") {
          promises.push(adminAPI.stats());
          promises.push(billingAPI.stats());
        }
        const results = await Promise.allSettled(promises);
        if (results[0].status === "fulfilled") setTodayApts(results[0].value.data);
        if (results[1].status === "fulfilled") setOccupancy(results[1].value.data);
        if (results[2]?.status === "fulfilled") setStats(results[2].value.data);
        if (results[3]?.status === "fulfilled") setBillingStats(results[3].value.data);
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    };
    fetchAll();
  }, [user]);

  // Module cards per role
  const ALL_MODULES = [
    { href: "/dashboard/appointments", icon: Calendar,     label: "Appointments",  desc: "Book & manage appointments",    color: "bg-blue-500",    roles: ["admin","doctor","receptionist"] },
    { href: "/dashboard/patients",     icon: Users,        label: "Patients",      desc: "Patient records & registration", color: "bg-indigo-500",  roles: ["admin","doctor","receptionist"] },
    { href: "/dashboard/doctors",      icon: Stethoscope,  label: "Doctors",       desc: "Doctor profiles & availability", color: "bg-cyan-500",    roles: ["admin","receptionist"] },
    { href: "/dashboard/billing",      icon: Receipt,      label: "Billing",       desc: "Bills, payments & invoices",     color: "bg-emerald-500", roles: ["admin","receptionist","accountant"] },
    { href: "/dashboard/pharmacy",     icon: Pill,         label: "Pharmacy",      desc: "Medicine inventory & dispense",  color: "bg-violet-500",  roles: ["admin","receptionist","accountant","doctor"] },
    { href: "/dashboard/laboratory",   icon: FlaskConical, label: "Laboratory",    desc: "Lab orders & test results",      color: "bg-pink-500",    roles: ["admin","doctor","receptionist"] },
    { href: "/dashboard/beds",         icon: BedDouble,    label: "Beds & Wards",  desc: "Admissions & bed management",    color: "bg-rose-500",    roles: ["admin","doctor","receptionist"] },
    { href: "/dashboard/staff",        icon: ShieldCheck,  label: "Staff",         desc: "Manage staff & approvals",       color: "bg-orange-500",  roles: ["admin"] },
    { href: "/dashboard/analytics",    icon: BarChart3,    label: "Analytics",     desc: "Revenue & performance charts",   color: "bg-teal-500",    roles: ["admin","accountant"] },
  ];

  const visibleModules = ALL_MODULES.filter(
    (m) => !user || m.roles.includes(user.role)
  );

  const primaryAction = user?.role === "accountant"
    ? { href: "/dashboard/billing", label: "Open Billing" }
    : { href: "/dashboard/appointments", label: "Open OPD Queue" };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    );
  }

  return (
    <div className="space-y-7">
      <section className="relative overflow-hidden rounded-[24px] bg-gradient-to-r from-[#083d78] via-[#0755a7] to-[#087f92] px-5 py-6 text-white shadow-xl shadow-blue-950/10 sm:px-7 sm:py-7 lg:px-9">
        <div className="absolute -right-14 -top-24 h-64 w-64 rounded-full border-[36px] border-white/[0.06]" />
        <div className="absolute bottom-[-90px] right-[18%] h-48 w-48 rounded-full bg-cyan-300/[0.07]" />
        <div className="relative flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-blue-50">
              <Activity size={14} /> Live hospital overview
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
              {getGreeting()}, {user?.first_name || "Team"}
            </h1>
            <p className="mt-2 text-sm text-blue-100 sm:text-base">
              {new Date().toLocaleDateString("en-IN", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <span className="rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-semibold capitalize text-white">
              {user?.role || "staff"} workspace
            </span>
            <Link href={primaryAction.href} className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-blue-800 shadow-sm transition hover:bg-blue-50">
              {primaryAction.label} <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Today's Appointments" value={todayApts.length} icon={Calendar} color="bg-blue-500" />
        {occupancy && (
          <StatCard title="Beds Occupied"
            value={`${occupancy.occupied}/${occupancy.total}`}
            icon={BedDouble} color="bg-rose-500"
            sub={`${occupancy.occupancy_percent}% occupancy`} />
        )}
        {stats && (
          <>
            <StatCard title="Total Patients"    value={stats.total_patients}    icon={Users}     color="bg-indigo-500" />
            <StatCard title="Active Doctors"    value={stats.active_doctors}    icon={UserCheck} color="bg-cyan-500" />
            <StatCard title="Total Staff"       value={stats.total_staff}       icon={Users}     color="bg-purple-500" />
            <StatCard title="Pending Approvals" value={stats.pending_approvals} icon={Clock}     color="bg-orange-500"
              sub={stats.pending_approvals > 0 ? "Action needed" : "All clear"} />
          </>
        )}
        {billingStats && (
          <>
            <StatCard title="Today's Collection"
              value={formatCurrency(billingStats.today_collection)} icon={IndianRupee} color="bg-emerald-500" />
            <StatCard title="Pending Payments"
              value={formatCurrency(billingStats.pending_amount)} icon={TrendingUp} color="bg-amber-500" />
          </>
        )}
      </div>

      <div>
        <div className="mb-4 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Hospital modules</h2>
            <p className="mt-1 text-sm text-slate-500">Open the tools available for your role.</p>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {visibleModules.map((m) => (
            <ModuleCard key={m.href} {...m}
              count={
                m.href === "/dashboard/appointments" ? `${todayApts.length} today` :
                m.href === "/dashboard/beds" && occupancy ? `${occupancy.available} beds available` :
                m.href === "/dashboard/staff" && stats?.pending_approvals > 0 ? `${stats.pending_approvals} pending` :
                undefined
              }
            />
          ))}
        </div>
      </div>

      {user?.role !== "accountant" && <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-6">
          <div>
            <h2 className="font-bold text-slate-900">Today&apos;s OPD Queue</h2>
            <p className="mt-0.5 text-xs text-slate-500">Current appointments and consultation status</p>
          </div>
          <Link href="/dashboard/appointments" className="flex items-center gap-1 text-sm font-semibold text-blue-600 hover:text-blue-800">
            View all <ArrowRight size={14} />
          </Link>
        </div>
        {todayApts.length === 0 ? (
          <div className="px-5 py-12 text-center text-sm text-slate-400">No appointments scheduled for today</div>
        ) : (
          <div className="divide-y divide-slate-100">
            {todayApts.slice(0, 8).map((apt: any) => (
              <div key={apt.id} className="flex items-center justify-between gap-4 px-5 py-3.5 transition-colors hover:bg-slate-50 sm:px-6">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 ring-1 ring-blue-100">
                    <span className="text-xs font-bold text-blue-700">#{apt.token_number}</span>
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-800">{apt.patient_name}</p>
                    <p className="truncate text-xs text-slate-500">{apt.doctor_name} • {apt.appointment_time}</p>
                  </div>
                </div>
                <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${statusColor(apt.status)}`}>
                  {apt.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>}

      {/* Pending approval alert */}
      {user?.role === "admin" && stats?.pending_approvals > 0 && (
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-orange-200 bg-orange-50 p-4 sm:flex-row sm:items-center sm:px-5">
          <div className="flex items-center gap-3">
            <AlertCircle size={20} className="text-orange-500" />
            <div>
              <p className="font-medium text-orange-800">{stats.pending_approvals} staff approval(s) pending</p>
              <p className="text-sm text-orange-600">New staff registrations awaiting your approval</p>
            </div>
          </div>
          <Link href="/dashboard/staff"
            className="inline-flex items-center justify-center rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-orange-600">
            Review Now
          </Link>
        </div>
      )}
    </div>
  );
}
