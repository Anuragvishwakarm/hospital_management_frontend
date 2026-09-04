"use client";
import { useEffect, useState } from "react";
import { billingAPI, appointmentAPI, bedAPI, adminAPI } from "@/lib/api";
import { formatCurrency } from "@/lib/utils";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from "recharts";

const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899"];

export default function AnalyticsPage() {
  const [stats, setStats]         = useState<any>(null);
  const [billing, setBilling]     = useState<any>(null);
  const [occupancy, setOccupancy] = useState<any>(null);
  const [loading, setLoading]     = useState(true);

  useEffect(() => {
    Promise.allSettled([adminAPI.stats(), billingAPI.stats(), bedAPI.occupancy()])
      .then(([s, b, o]) => {
        if (s.status === "fulfilled") setStats(s.value.data);
        if (b.status === "fulfilled") setBilling(b.value.data);
        if (o.status === "fulfilled") setOccupancy(o.value.data);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
    </div>
  );

  const staffData = stats ? [
    { name: "Doctors", value: stats.total_doctors },
    { name: "Other Staff", value: stats.total_staff - stats.total_doctors },
    { name: "Patients", value: stats.total_patients },
  ] : [];

  const bedData = occupancy ? [
    { name: "Occupied", value: occupancy.occupied },
    { name: "Available", value: occupancy.available },
  ] : [];

  const billingData = billing ? [
    { name: "Total Revenue",    amount: billing.total_revenue },
    { name: "Today Collection", amount: billing.today_collection },
    { name: "Pending",          amount: billing.pending_amount },
  ] : [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Analytics</h1>
        <p className="text-gray-500 text-sm">Hospital performance overview</p>
      </div>

      {/* KPI row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats && [
          { label: "Total Patients", value: stats.total_patients,    color: "bg-blue-500" },
          { label: "Active Doctors", value: stats.active_doctors,    color: "bg-green-500" },
          { label: "Total Staff",    value: stats.total_staff,       color: "bg-purple-500" },
          { label: "Pending Approvals", value: stats.pending_approvals, color: "bg-orange-500" },
        ].map((k) => (
          <div key={k.label} className="bg-white rounded-xl border border-gray-200 p-4">
            <div className={`w-2 h-2 rounded-full ${k.color} mb-2`} />
            <p className="text-2xl font-bold text-gray-900">{k.value}</p>
            <p className="text-xs text-gray-500">{k.label}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Revenue Chart */}
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h2 className="font-semibold text-gray-800 mb-4">Revenue Overview</h2>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={billingData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `₹${(v/1000).toFixed(0)}k`} />
              <Tooltip formatter={(v) => formatCurrency(Number(v))} />
              <Bar dataKey="amount" fill="#3b82f6" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Staff Distribution */}
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h2 className="font-semibold text-gray-800 mb-4">User Distribution</h2>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={staffData} cx="50%" cy="50%" outerRadius={80} dataKey="value" label={({ name, value }) => `${name}: ${value}`}>
                {staffData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Bed Occupancy */}
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h2 className="font-semibold text-gray-800 mb-4">Bed Occupancy</h2>
          {occupancy && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-3xl font-bold text-gray-900">{occupancy.occupancy_percent}%</span>
                <span className="text-sm text-gray-500">{occupancy.occupied} / {occupancy.total} beds</span>
              </div>
              <div className="w-full bg-gray-100 rounded-full h-4">
                <div className="bg-blue-500 h-4 rounded-full transition-all"
                  style={{ width: `${occupancy.occupancy_percent}%` }} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-red-50 rounded-lg p-3 text-center">
                  <p className="text-xl font-bold text-red-600">{occupancy.occupied}</p>
                  <p className="text-xs text-red-500">Occupied</p>
                </div>
                <div className="bg-green-50 rounded-lg p-3 text-center">
                  <p className="text-xl font-bold text-green-600">{occupancy.available}</p>
                  <p className="text-xs text-green-500">Available</p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Billing summary */}
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h2 className="font-semibold text-gray-800 mb-4">Financial Summary</h2>
          {billing && (
            <div className="space-y-3">
              {[
                { label: "Total Revenue",    value: billing.total_revenue,    color: "text-green-600" },
                { label: "Today Collection", value: billing.today_collection, color: "text-blue-600" },
                { label: "Pending Amount",   value: billing.pending_amount,   color: "text-orange-600" },
                { label: "Total Bills",      value: billing.total_bills,      color: "text-purple-600", currency: false },
              ].map((r) => (
                <div key={r.label} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
                  <span className="text-sm text-gray-600">{r.label}</span>
                  <span className={`font-bold ${r.color}`}>
                    {r.currency === false ? r.value : formatCurrency(r.value)}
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
