"use client";
import { useEffect, useState } from "react";
import { billingAPI } from "@/lib/api";
import { formatCurrency, formatDate, statusColor } from "@/lib/utils";
import { Plus, Search, IndianRupee, TrendingUp, Clock, AlertCircle } from "lucide-react";
import toast from "react-hot-toast";
import Link from "next/link";

const STATUS_TABS = ["all", "pending", "partial", "paid", "cancelled"];

export default function BillingPage() {
  const [bills, setBills] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [tab, setTab] = useState("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  const fetchBills = async () => {
    setLoading(true);
    try {
      const params: any = {};
      if (tab !== "all") params.status = tab;
      const [b, s] = await Promise.all([billingAPI.list(params), billingAPI.stats()]);
      setBills(b.data);
      setStats(s.data);
    } catch { toast.error("Failed to load billing data"); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchBills(); }, [tab]);

  const filtered = bills.filter((b) =>
    `${b.patient_name} ${b.bill_number}`.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Billing</h1>
          <p className="text-gray-500 text-sm">Manage patient bills and payments</p>
        </div>
        <Link href="/dashboard/billing/new"
          className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700">
          <Plus size={16} /> New Bill
        </Link>
      </div>

      {/* Stats */}
      {stats && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: "Total Revenue",    value: formatCurrency(stats.total_revenue),    icon: TrendingUp,  color: "bg-green-500" },
            { label: "Today Collection", value: formatCurrency(stats.today_collection), icon: IndianRupee, color: "bg-blue-500" },
            { label: "Pending Amount",   value: formatCurrency(stats.pending_amount),   icon: Clock,       color: "bg-orange-500" },
            { label: "Total Bills",      value: stats.total_bills,                      icon: AlertCircle, color: "bg-purple-500" },
          ].map((s) => (
            <div key={s.label} className="bg-white rounded-xl border border-gray-200 p-4 flex items-center gap-3">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${s.color}`}>
                <s.icon size={18} className="text-white" />
              </div>
              <div>
                <p className="text-xs text-gray-500">{s.label}</p>
                <p className="font-bold text-gray-900 text-lg">{s.value}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-1 bg-gray-100 p-1 rounded-xl w-fit">
        {STATUS_TABS.map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg capitalize transition-colors ${
              tab === t ? "bg-white shadow text-blue-600" : "text-gray-500 hover:text-gray-700"
            }`}>
            {t}
          </button>
        ))}
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input value={search} onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by patient or bill no..."
          className="pl-9 pr-3 py-2 border border-gray-300 rounded-lg text-sm w-full focus:outline-none focus:ring-2 focus:ring-blue-500" />
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center h-40">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-12 text-gray-400 text-sm">No bills found</div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                {["Bill No", "Patient", "Total", "Paid", "Due", "Status", "Date", "Actions"].map((h) => (
                  <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filtered.map((b: any) => (
                <tr key={b.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <span className="font-mono text-xs bg-gray-100 px-2 py-1 rounded">{b.bill_number}</span>
                  </td>
                  <td className="px-4 py-3 font-medium text-gray-800">{b.patient_name}</td>
                  <td className="px-4 py-3 font-semibold text-gray-800">{formatCurrency(b.total_amount)}</td>
                  <td className="px-4 py-3 text-green-600">{formatCurrency(b.total_amount - b.due_amount)}</td>
                  <td className="px-4 py-3 text-red-600 font-medium">{formatCurrency(b.due_amount)}</td>
                  <td className="px-4 py-3">
                    <span className={`text-xs px-2 py-1 rounded-full font-medium ${statusColor(b.status)}`}>{b.status}</span>
                  </td>
                  <td className="px-4 py-3 text-gray-500">{formatDate(b.created_at)}</td>
                  <td className="px-4 py-3">
                    <Link href={`/dashboard/billing/${b.id}`}
                      className="text-blue-600 hover:underline text-xs font-medium">View</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
