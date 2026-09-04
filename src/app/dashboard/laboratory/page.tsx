"use client";
import { useEffect, useState } from "react";
import { labAPI } from "@/lib/api";
import { statusColor, formatDateTime } from "@/lib/utils";
import { Plus, FlaskConical, CheckCircle } from "lucide-react";
import toast from "react-hot-toast";
import Link from "next/link";

const STATUS_TABS = ["all", "ordered", "sample_collected", "processing", "completed"];

export default function LaboratoryPage() {
  const [orders, setOrders] = useState<any[]>([]);
  const [tab, setTab] = useState("all");
  const [loading, setLoading] = useState(true);

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const params: any = {};
      if (tab !== "all") params.status = tab;
      const res = await labAPI.orders(params);
      setOrders(res.data);
    } catch { toast.error("Failed to load lab orders"); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchOrders(); }, [tab]);

  const advance = async (order: any) => {
    try {
      if (order.status === "ordered") await labAPI.collectSample(order.id);
      else if (order.status === "sample_collected") await labAPI.startProcess(order.id);
      toast.success("Status updated!");
      fetchOrders();
    } catch { toast.error("Failed to update status"); }
  };

  const NEXT_ACTION: Record<string, string> = {
    ordered: "Collect Sample",
    sample_collected: "Start Processing",
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Laboratory</h1>
          <p className="text-gray-500 text-sm">Lab orders and test results</p>
        </div>
        <div className="flex gap-2">
          <Link href="/dashboard/laboratory/tests"
            className="flex items-center gap-2 border border-gray-300 text-gray-700 px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-50">
            <FlaskConical size={16} /> Test Catalog
          </Link>
          <Link href="/dashboard/laboratory/new"
            className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700">
            <Plus size={16} /> New Order
          </Link>
        </div>
      </div>

      {/* Status Tabs */}
      <div className="flex gap-1 bg-gray-100 p-1 rounded-xl w-fit flex-wrap">
        {STATUS_TABS.map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg capitalize transition-colors ${
              tab === t ? "bg-white shadow text-blue-600" : "text-gray-500 hover:text-gray-700"
            }`}>
            {t.replace("_", " ")}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center h-40">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600" />
          </div>
        ) : orders.length === 0 ? (
          <div className="text-center py-12 text-gray-400 text-sm">No lab orders found</div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                {["Order ID", "Patient", "Tests", "Status", "Created", "Actions"].map((h) => (
                  <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {orders.map((o: any) => (
                <tr key={o.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <span className="font-mono text-xs bg-gray-100 px-2 py-1 rounded">#{o.id}</span>
                  </td>
                  <td className="px-4 py-3 font-medium text-gray-800">{o.patient_name}</td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      {o.items.slice(0, 3).map((item: any) => (
                        <span key={item.id} className="text-xs bg-purple-50 text-purple-700 px-2 py-0.5 rounded">
                          {item.test_name}
                        </span>
                      ))}
                      {o.items.length > 3 && (
                        <span className="text-xs text-gray-400">+{o.items.length - 3} more</span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`text-xs px-2 py-1 rounded-full font-medium capitalize ${statusColor(o.status)}`}>
                      {o.status.replace(/_/g, " ")}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-500">{formatDateTime(o.created_at)}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      {NEXT_ACTION[o.status] && (
                        <button onClick={() => advance(o)}
                          className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded hover:bg-blue-200 font-medium">
                          {NEXT_ACTION[o.status]}
                        </button>
                      )}
                      {o.status === "processing" && (
                        <Link href={`/dashboard/laboratory/${o.id}/results`}
                          className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded hover:bg-green-200 font-medium">
                          Enter Results
                        </Link>
                      )}
                      <Link href={`/dashboard/laboratory/${o.id}`}
                        className="text-xs text-blue-600 hover:underline font-medium">View</Link>
                    </div>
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
