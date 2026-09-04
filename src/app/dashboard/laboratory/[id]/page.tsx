"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { labAPI } from "@/lib/api";
import { statusColor, formatDateTime } from "@/lib/utils";
import { ArrowLeft, CheckCircle, FlaskConical, AlertTriangle, Loader2, Printer } from "lucide-react";
import toast from "react-hot-toast";
import Link from "next/link";

export default function LabOrderDetailPage() {
  const params  = useParams();
  const orderId = Number(Array.isArray(params.id) ? params.id[0] : params.id);
  const router  = useRouter();

  const [order, setOrder]         = useState<any>(null);
  const [loading, setLoading]     = useState(true);
  const [advancing, setAdvancing] = useState(false);
  const [results, setResults]     = useState<Record<number, { result: string; is_abnormal: boolean; remarks: string }>>({});
  const [saving, setSaving]       = useState(false);

  const fetchOrder = async () => {
    if (!orderId || isNaN(orderId)) { router.push("/dashboard/laboratory"); return; }
    setLoading(true);
    try {
      const res = await labAPI.getOrder(orderId);
      setOrder(res.data);
      // Init results state
      const init: any = {};
      res.data.items.forEach((item: any) => {
        init[item.test_id] = {
          result:      item.result      || "",
          is_abnormal: item.is_abnormal || false,
          remarks:     item.remarks     || "",
        };
      });
      setResults(init);
    } catch { toast.error("Order not found"); router.push("/dashboard/laboratory"); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchOrder(); }, [orderId]);

  const handleAdvance = async () => {
    setAdvancing(true);
    try {
      if (order.status === "ordered") {
        await labAPI.collectSample(orderId);
        toast.success("Sample collected!");
      } else if (order.status === "sample_collected") {
        await labAPI.startProcess(orderId);
        toast.success("Processing started!");
      }
      fetchOrder();
    } catch { toast.error("Failed to update status"); }
    finally { setAdvancing(false); }
  };

  const handleSaveResults = async () => {
    const payload = order.items.map((item: any) => ({
      test_id:     item.test_id,
      result:      results[item.test_id]?.result      || "",
      is_abnormal: results[item.test_id]?.is_abnormal || false,
      remarks:     results[item.test_id]?.remarks     || "",
    }));

    if (payload.some((r: any) => !r.result)) {
      toast.error("Fill result for all tests"); return;
    }

    setSaving(true);
    try {
      await labAPI.enterResults(orderId, payload);
      toast.success("Results saved! Order completed.");
      fetchOrder();
    } catch (err: any) {
      toast.error(err.response?.data?.detail || "Failed to save results");
    } finally { setSaving(false); }
  };

  const setResult = (testId: number, field: string, value: any) => {
    setResults((prev) => ({ ...prev, [testId]: { ...prev[testId], [field]: value } }));
  };

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
    </div>
  );

  if (!order) return null;

  const NEXT_ACTION: Record<string, string> = {
    ordered:          "Collect Sample",
    sample_collected: "Start Processing",
  };

  const STATUS_STEPS = ["ordered", "sample_collected", "processing", "completed"];
  const currentStep  = STATUS_STEPS.indexOf(order.status);

  return (
    <div className="space-y-6 max-w-3xl">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/dashboard/laboratory" className="p-2 hover:bg-gray-100 rounded-lg">
            <ArrowLeft size={18} />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Lab Order #{orderId}</h1>
            <p className="text-gray-500 text-sm">{order.patient_name}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {order.status === "completed" && (
            <Link href={`/dashboard/laboratory/${orderId}/report`}
              className="flex items-center gap-2 border border-gray-300 text-gray-700 px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-50">
              <Printer size={15} /> Print Report
            </Link>
          )}
          {NEXT_ACTION[order.status] && (
            <button onClick={handleAdvance} disabled={advancing}
              className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-60">
              {advancing && <Loader2 size={14} className="animate-spin" />}
              {NEXT_ACTION[order.status]}
            </button>
          )}
        </div>
      </div>

      {/* Status Stepper */}
      <div className="bg-white rounded-xl border border-gray-200 p-5">
        <div className="flex items-center justify-between">
          {STATUS_STEPS.map((step, i) => (
            <div key={step} className="flex items-center flex-1">
              <div className="flex flex-col items-center">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${
                  i < currentStep  ? "bg-green-500 text-white" :
                  i === currentStep ? "bg-blue-600 text-white" :
                  "bg-gray-100 text-gray-400"
                }`}>
                  {i < currentStep ? <CheckCircle size={16} /> : i + 1}
                </div>
                <p className={`text-xs mt-1 capitalize text-center ${
                  i <= currentStep ? "text-gray-700 font-medium" : "text-gray-400"
                }`}>{step.replace(/_/g, " ")}</p>
              </div>
              {i < STATUS_STEPS.length - 1 && (
                <div className={`flex-1 h-0.5 mx-2 mb-4 ${i < currentStep ? "bg-green-400" : "bg-gray-200"}`} />
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Order Info */}
      <div className="bg-white rounded-xl border border-gray-200 p-5">
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm">
          {[
            { label: "Patient",   value: order.patient_name },
            { label: "Status",    value: order.status.replace(/_/g, " ") },
            { label: "Created",   value: formatDateTime(order.created_at) },
            { label: "Sample Collected", value: order.sample_collected_at ? formatDateTime(order.sample_collected_at) : "—" },
            { label: "Completed", value: order.completed_at ? formatDateTime(order.completed_at) : "—" },
            { label: "Notes",     value: order.notes || "—" },
          ].map((f) => (
            <div key={f.label}>
              <p className="text-xs text-gray-400">{f.label}</p>
              <p className="font-medium text-gray-800 capitalize">{f.value}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Tests + Results */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
          <h3 className="font-semibold text-gray-800">
            Tests ({order.items.length})
          </h3>
          <span className={`text-xs px-2 py-1 rounded-full font-medium capitalize ${statusColor(order.status)}`}>
            {order.status.replace(/_/g, " ")}
          </span>
        </div>

        <div className="divide-y divide-gray-50">
          {order.items.map((item: any) => (
            <div key={item.id} className="p-5">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <p className="font-medium text-gray-800">{item.test_name}</p>
                  {item.is_abnormal && (
                    <span className="inline-flex items-center gap-1 text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded-full font-medium mt-1">
                      <AlertTriangle size={11} /> Abnormal
                    </span>
                  )}
                </div>
                {order.status === "completed" && item.result && (
                  <span className={`text-sm font-bold px-3 py-1 rounded-lg ${
                    item.is_abnormal ? "bg-red-100 text-red-700" : "bg-green-100 text-green-700"
                  }`}>
                    {item.result}
                  </span>
                )}
              </div>

              {/* Completed — show results */}
              {order.status === "completed" && (
                <div className="bg-gray-50 rounded-lg p-3 text-sm">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <p className="text-xs text-gray-400">Result</p>
                      <p className="font-medium text-gray-800">{item.result || "—"}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-400">Remarks</p>
                      <p className="text-gray-600">{item.remarks || "—"}</p>
                    </div>
                    {item.tested_at && (
                      <div>
                        <p className="text-xs text-gray-400">Tested At</p>
                        <p className="text-gray-600">{formatDateTime(item.tested_at)}</p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Processing — enter results */}
              {order.status === "processing" && (
                <div className="bg-blue-50 rounded-lg p-4 space-y-3">
                  <p className="text-xs font-medium text-blue-700">Enter Result</p>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-gray-500 mb-1">Result *</label>
                      <input value={results[item.test_id]?.result || ""}
                        onChange={(e) => setResult(item.test_id, "result", e.target.value)}
                        placeholder="e.g. 12.5 g/dL"
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                    </div>
                    <div>
                      <label className="block text-xs text-gray-500 mb-1">Remarks</label>
                      <input value={results[item.test_id]?.remarks || ""}
                        onChange={(e) => setResult(item.test_id, "remarks", e.target.value)}
                        placeholder="Optional remarks"
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                    </div>
                  </div>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox"
                      checked={results[item.test_id]?.is_abnormal || false}
                      onChange={(e) => setResult(item.test_id, "is_abnormal", e.target.checked)}
                      className="rounded" />
                    <span className="text-sm text-red-600 font-medium">Mark as Abnormal</span>
                  </label>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Save Results Button */}
        {order.status === "processing" && (
          <div className="px-5 py-4 border-t border-gray-100 bg-gray-50">
            <button onClick={handleSaveResults} disabled={saving}
              className="flex items-center gap-2 bg-green-600 text-white px-6 py-2.5 rounded-lg font-medium hover:bg-green-700 disabled:opacity-60">
              {saving && <Loader2 size={14} className="animate-spin" />}
              {saving ? "Saving..." : "Save Results & Complete Order"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}