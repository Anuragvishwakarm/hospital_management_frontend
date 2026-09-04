"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { labAPI } from "@/lib/api";
import { formatDate, formatDateTime } from "@/lib/utils";
import { Printer, Download, ArrowLeft, AlertTriangle, CheckCircle } from "lucide-react";
import Link from "next/link";
import toast from "react-hot-toast";

export default function LabReportPage() {
  const params  = useParams();
  const orderId = Number(Array.isArray(params.id) ? params.id[0] : params.id);
  const router  = useRouter();

  const [order, setOrder]   = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!orderId || isNaN(orderId)) { router.push("/dashboard/laboratory"); return; }
    labAPI.getOrder(orderId)
      .then((r) => {
        if (r.data.status !== "completed") {
          toast.error("Report available only after order is completed");
          router.push(`/dashboard/laboratory/${orderId}`);
          return;
        }
        setOrder(r.data);
      })
      .catch(() => { toast.error("Order not found"); router.push("/dashboard/laboratory"); })
      .finally(() => setLoading(false));
  }, [orderId]);

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
    </div>
  );

  if (!order) return null;

  const hasAbnormal = order.items.some((i: any) => i.is_abnormal);

  return (
    <>
      {/* Print Styles */}
      <style>{`
        @media print {
          body * { visibility: hidden; }
          #report-root, #report-root * { visibility: visible; }
          #report-root { position: fixed; top: 0; left: 0; width: 100%; }
          .no-print { display: none !important; }
          @page { margin: 10mm; size: A4; }
        }
      `}</style>

      {/* Action Bar */}
      <div className="no-print flex items-center justify-between mb-6 max-w-3xl mx-auto">
        <Link href={`/dashboard/laboratory/${orderId}`}
          className="flex items-center gap-2 text-gray-600 hover:text-gray-900 text-sm font-medium">
          <ArrowLeft size={16} /> Back to Order
        </Link>
        <div className="flex gap-3">
          <button onClick={() => window.print()}
            className="flex items-center gap-2 border border-gray-300 text-gray-700 px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-50">
            <Printer size={15} /> Print
          </button>
          <button onClick={() => window.print()}
            className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700">
            <Download size={15} /> Download PDF
          </button>
        </div>
      </div>

      {/* Report */}
      <div id="report-root" className="max-w-3xl mx-auto bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">

        {/* Header */}
        <div className="bg-blue-700 px-8 py-6 text-white">
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-2xl font-bold tracking-wide">SAHARA HOSPITAL</h1>
              <p className="text-blue-200 text-sm mt-0.5">SH 5, Rajpura Chauraha, Chedibeer</p>
              <p className="text-blue-200 text-sm">Bhadohi Nagar Palika, UP 221401</p>
              <p className="text-blue-200 text-sm">Ph: 084299 33131</p>
            </div>
            <div className="text-right">
              <p className="text-blue-100 text-xs font-semibold uppercase tracking-widest">Lab Report</p>
              <p className="text-2xl font-bold mt-1">#{orderId}</p>
              <p className="text-blue-200 text-sm mt-1">{formatDate(order.created_at)}</p>
              <span className="inline-block mt-2 bg-green-400 text-green-900 text-xs font-bold px-3 py-1 rounded-full uppercase">
                Completed
              </span>
            </div>
          </div>
        </div>

        {/* Patient Info */}
        <div className="px-8 py-5 bg-gray-50 border-b border-gray-100">
          <div className="grid grid-cols-3 gap-6 text-sm">
            <div>
              <p className="text-xs text-gray-400 uppercase font-semibold mb-1">Patient Name</p>
              <p className="font-bold text-gray-900 text-base">{order.patient_name}</p>
            </div>
            <div>
              <p className="text-xs text-gray-400 uppercase font-semibold mb-1">Ordered By</p>
              <p className="font-medium text-gray-700">
                {order.doctor_id ? `Dr. #${order.doctor_id}` : "Self / Walk-in"}
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-400 uppercase font-semibold mb-1">Report Date</p>
              <p className="font-medium text-gray-700">{formatDateTime(order.completed_at)}</p>
            </div>
          </div>

          {/* Sample info */}
          <div className="grid grid-cols-3 gap-6 mt-4 text-sm">
            <div>
              <p className="text-xs text-gray-400 uppercase font-semibold mb-1">Sample Collected</p>
              <p className="text-gray-600">{order.sample_collected_at ? formatDateTime(order.sample_collected_at) : "—"}</p>
            </div>
            <div>
              <p className="text-xs text-gray-400 uppercase font-semibold mb-1">Order ID</p>
              <p className="font-mono text-gray-600">LAB-{String(orderId).padStart(5, "0")}</p>
            </div>
            {order.notes && (
              <div>
                <p className="text-xs text-gray-400 uppercase font-semibold mb-1">Notes</p>
                <p className="text-gray-600">{order.notes}</p>
              </div>
            )}
          </div>
        </div>

        {/* Abnormal Alert Banner */}
        {hasAbnormal && (
          <div className="mx-8 mt-5 bg-red-50 border border-red-200 rounded-xl px-4 py-3 flex items-center gap-3">
            <AlertTriangle size={18} className="text-red-500 shrink-0" />
            <div>
              <p className="text-sm font-bold text-red-700">Abnormal Values Detected</p>
              <p className="text-xs text-red-500">One or more test results are outside normal range. Please consult your doctor.</p>
            </div>
          </div>
        )}

        {/* Results Table */}
        <div className="px-8 py-5">
          <h2 className="font-bold text-gray-800 mb-4 text-base border-b border-gray-200 pb-2">
            Test Results
          </h2>

          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 rounded-lg">
                <th className="text-left px-3 py-2.5 text-xs font-semibold text-gray-500 uppercase rounded-l-lg">Test Name</th>
                <th className="text-left px-3 py-2.5 text-xs font-semibold text-gray-500 uppercase">Result</th>
                <th className="text-left px-3 py-2.5 text-xs font-semibold text-gray-500 uppercase">Normal Range</th>
                <th className="text-left px-3 py-2.5 text-xs font-semibold text-gray-500 uppercase">Status</th>
                <th className="text-left px-3 py-2.5 text-xs font-semibold text-gray-500 uppercase rounded-r-lg">Remarks</th>
              </tr>
            </thead>
            <tbody>
              {order.items.map((item: any, i: number) => (
                <tr key={item.id} className={`border-b border-gray-100 ${
                  item.is_abnormal ? "bg-red-50" : i % 2 === 0 ? "bg-white" : "bg-gray-50/50"
                }`}>
                  <td className="px-3 py-3">
                    <p className="font-semibold text-gray-800">{item.test_name}</p>
                    {item.tested_at && (
                      <p className="text-xs text-gray-400 mt-0.5">{formatDateTime(item.tested_at)}</p>
                    )}
                  </td>
                  <td className="px-3 py-3">
                    <span className={`text-base font-bold ${item.is_abnormal ? "text-red-600" : "text-gray-900"}`}>
                      {item.result || "—"}
                    </span>
                  </td>
                  <td className="px-3 py-3 text-gray-500 text-xs">
                    {/* We'd need the test catalog data for normal range — showing placeholder */}
                    —
                  </td>
                  <td className="px-3 py-3">
                    {item.is_abnormal ? (
                      <span className="inline-flex items-center gap-1 text-xs bg-red-100 text-red-700 px-2 py-1 rounded-full font-bold">
                        <AlertTriangle size={11} /> Abnormal
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full font-bold">
                        <CheckCircle size={11} /> Normal
                      </span>
                    )}
                  </td>
                  <td className="px-3 py-3 text-gray-500 text-xs">{item.remarks || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Summary */}
        <div className="px-8 pb-6">
          <div className="grid grid-cols-3 gap-4 text-center">
            <div className="bg-blue-50 rounded-xl p-3">
              <p className="text-2xl font-bold text-blue-700">{order.items.length}</p>
              <p className="text-xs text-blue-500 mt-0.5">Tests Done</p>
            </div>
            <div className="bg-green-50 rounded-xl p-3">
              <p className="text-2xl font-bold text-green-700">
                {order.items.filter((i: any) => !i.is_abnormal).length}
              </p>
              <p className="text-xs text-green-500 mt-0.5">Normal</p>
            </div>
            <div className={`rounded-xl p-3 ${hasAbnormal ? "bg-red-50" : "bg-gray-50"}`}>
              <p className={`text-2xl font-bold ${hasAbnormal ? "text-red-700" : "text-gray-400"}`}>
                {order.items.filter((i: any) => i.is_abnormal).length}
              </p>
              <p className={`text-xs mt-0.5 ${hasAbnormal ? "text-red-500" : "text-gray-400"}`}>Abnormal</p>
            </div>
          </div>
        </div>

        {/* Disclaimer */}
        <div className="px-8 pb-5">
          <div className="bg-yellow-50 border border-yellow-200 rounded-xl px-4 py-3 text-xs text-yellow-800">
            <p className="font-semibold mb-1">Important Notice</p>
            <p>This report is for medical reference only. Please consult your physician for interpretation of results. Values may vary based on age, sex, and clinical condition.</p>
          </div>
        </div>

        {/* Footer */}
        <div className="px-8 py-5 bg-gray-50 border-t border-gray-100">
          <div className="flex items-center justify-between text-xs text-gray-400">
            <div>
              <p className="font-medium text-gray-500 mb-0.5">Sahara Hospital Laboratory</p>
              <p>This is a computer-generated report and is valid without signature.</p>
            </div>
            <div className="text-right">
              <p>Open 24 Hours · 7 Days a Week</p>
              <p>Ph: 084299 33131</p>
            </div>
          </div>
          <div className="mt-3 pt-3 border-t border-gray-200 flex justify-between text-xs text-gray-300">
            <span>Generated: {formatDateTime(new Date().toISOString())}</span>
            <span>Order: LAB-{String(orderId).padStart(5, "0")}</span>
          </div>
        </div>
      </div>
    </>
  );
}