"use client";
import { useEffect, useState, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import { billingAPI } from "@/lib/api";
import { formatCurrency, formatDate, formatDateTime } from "@/lib/utils";
import { Printer, Download, ArrowLeft } from "lucide-react";
import Link from "next/link";
import toast from "react-hot-toast";

export default function InvoicePage() {
  const params  = useParams();
  const billId  = Number(Array.isArray(params.id) ? params.id[0] : params.id);
  const router  = useRouter();
  const printRef = useRef<HTMLDivElement>(null);

  const [bill, setBill]     = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!billId || isNaN(billId)) { router.push("/dashboard/billing"); return; }
    billingAPI.get(billId)
      .then((r) => setBill(r.data))
      .catch(() => { toast.error("Bill not found"); router.push("/dashboard/billing"); })
      .finally(() => setLoading(false));
  }, [billId]);

  const handlePrint = () => window.print();

  const handleDownload = () => {
    window.print();
  };

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
    </div>
  );

  if (!bill) return null;

  const paidAmount = Number(bill.paid_amount) || 0;
  const dueAmount  = Number(bill.due_amount)  || 0;

  return (
    <>
      {/* ── Print Styles ─────────────────────────────────────────────── */}
      <style>{`
        @media print {
          body * { visibility: hidden; }
          #invoice-root, #invoice-root * { visibility: visible; }
          #invoice-root { position: fixed; top: 0; left: 0; width: 100%; }
          .no-print { display: none !important; }
          @page { margin: 10mm; size: A4; }
        }
      `}</style>

      {/* ── Action Bar (hidden on print) ─────────────────────────────── */}
      <div className="no-print flex items-center justify-between mb-6 max-w-3xl mx-auto">
        <Link href={`/dashboard/billing/${billId}`}
          className="flex items-center gap-2 text-gray-600 hover:text-gray-900 text-sm font-medium">
          <ArrowLeft size={16} /> Back to Bill
        </Link>
        <div className="flex gap-3">
          <button onClick={handlePrint}
            className="flex items-center gap-2 border border-gray-300 text-gray-700 px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-50">
            <Printer size={15} /> Print
          </button>
          <button onClick={handleDownload}
            className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700">
            <Download size={15} /> Download PDF
          </button>
        </div>
      </div>

      {/* ── Invoice ──────────────────────────────────────────────────── */}
      <div id="invoice-root" ref={printRef}
        className="max-w-3xl mx-auto bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">

        {/* Header */}
        <div className="bg-blue-600 px-8 py-6 text-white">
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-2xl font-bold tracking-wide">SAHARA HOSPITAL</h1>
              <p className="text-blue-200 text-sm mt-0.5">SH 5, Rajpura Chauraha, Chedibeer</p>
              <p className="text-blue-200 text-sm">Bhadohi Nagar Palika, UP 221401</p>
              <p className="text-blue-200 text-sm">Ph: 084299 33131</p>
            </div>
            <div className="text-right">
              <p className="text-blue-100 text-sm font-medium uppercase tracking-widest">Tax Invoice</p>
              <p className="text-2xl font-bold mt-1">{bill.bill_number}</p>
              <p className="text-blue-200 text-sm mt-1">{formatDate(bill.created_at)}</p>
              <span className={`inline-block mt-2 px-3 py-1 rounded-full text-xs font-bold uppercase ${
                bill.status === "paid"      ? "bg-green-400 text-green-900" :
                bill.status === "partial"   ? "bg-yellow-300 text-yellow-900" :
                bill.status === "cancelled" ? "bg-red-300 text-red-900" :
                "bg-orange-300 text-orange-900"
              }`}>
                {bill.status}
              </span>
            </div>
          </div>
        </div>

        {/* Patient Info */}
        <div className="px-8 py-5 border-b border-gray-100 bg-gray-50">
          <div className="grid grid-cols-2 gap-6">
            <div>
              <p className="text-xs text-gray-400 uppercase font-semibold mb-1">Billed To</p>
              <p className="font-bold text-gray-900 text-lg">{bill.patient_name}</p>
              {bill.appointment_id && (
                <p className="text-sm text-gray-500">Appointment #{bill.appointment_id}</p>
              )}
            </div>
            <div className="text-right">
              <p className="text-xs text-gray-400 uppercase font-semibold mb-1">Invoice Details</p>
              <p className="text-sm text-gray-600">
                <span className="font-medium">Bill No:</span> {bill.bill_number}
              </p>
              <p className="text-sm text-gray-600">
                <span className="font-medium">Date:</span> {formatDate(bill.created_at)}
              </p>
            </div>
          </div>
        </div>

        {/* Items Table */}
        <div className="px-8 py-5">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b-2 border-gray-200">
                <th className="text-left py-2 text-xs font-semibold text-gray-500 uppercase w-8">#</th>
                <th className="text-left py-2 text-xs font-semibold text-gray-500 uppercase">Description</th>
                <th className="text-left py-2 text-xs font-semibold text-gray-500 uppercase">Category</th>
                <th className="text-center py-2 text-xs font-semibold text-gray-500 uppercase w-16">Qty</th>
                <th className="text-right py-2 text-xs font-semibold text-gray-500 uppercase">Unit Price</th>
                <th className="text-right py-2 text-xs font-semibold text-gray-500 uppercase">Amount</th>
              </tr>
            </thead>
            <tbody>
              {bill.items?.map((item: any, i: number) => (
                <tr key={item.id} className="border-b border-gray-50">
                  <td className="py-3 text-gray-400 text-xs">{i + 1}</td>
                  <td className="py-3 font-medium text-gray-800">{item.description}</td>
                  <td className="py-3 text-gray-500 capitalize text-xs">{item.category || "—"}</td>
                  <td className="py-3 text-center text-gray-600">{item.quantity}</td>
                  <td className="py-3 text-right text-gray-600">{formatCurrency(item.unit_price)}</td>
                  <td className="py-3 text-right font-semibold text-gray-800">{formatCurrency(item.total_price)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Summary */}
        <div className="px-8 pb-6">
          <div className="flex justify-end">
            <div className="w-64 space-y-2 text-sm">
              <div className="flex justify-between text-gray-600">
                <span>Subtotal</span>
                <span>{formatCurrency(bill.subtotal)}</span>
              </div>
              {Number(bill.discount) > 0 && (
                <div className="flex justify-between text-green-600">
                  <span>Discount</span>
                  <span>- {formatCurrency(bill.discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-gray-600">
                <span>GST ({bill.gst_percent}%)</span>
                <span>{formatCurrency(bill.gst_amount)}</span>
              </div>
              <div className="border-t-2 border-gray-200 pt-2 flex justify-between font-bold text-base text-gray-900">
                <span>Total Amount</span>
                <span>{formatCurrency(bill.total_amount)}</span>
              </div>
              <div className="flex justify-between text-green-600 font-medium">
                <span>Paid</span>
                <span>{formatCurrency(paidAmount)}</span>
              </div>
              <div className={`flex justify-between font-bold text-base border-t pt-2 ${
                dueAmount > 0 ? "text-red-600" : "text-green-600"
              }`}>
                <span>{dueAmount > 0 ? "Balance Due" : "Paid in Full"}</span>
                <span>{formatCurrency(dueAmount)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Payment History */}
        {bill.payments?.length > 0 && (
          <div className="px-8 pb-6">
            <p className="text-xs font-semibold text-gray-400 uppercase mb-3">Payment History</p>
            <div className="border border-gray-100 rounded-lg overflow-hidden">
              {bill.payments.map((pmt: any, i: number) => (
                <div key={pmt.id} className={`flex items-center justify-between px-4 py-2.5 text-sm ${
                  i % 2 === 0 ? "bg-white" : "bg-gray-50"
                }`}>
                  <div className="flex items-center gap-4">
                    <span className="text-gray-400 text-xs">{formatDateTime(pmt.paid_at)}</span>
                    <span className="bg-green-100 text-green-700 text-xs px-2 py-0.5 rounded capitalize font-medium">
                      {pmt.payment_mode}
                    </span>
                    {pmt.reference_no && (
                      <span className="text-gray-400 text-xs font-mono">Ref: {pmt.reference_no}</span>
                    )}
                  </div>
                  <span className="font-bold text-green-600">{formatCurrency(pmt.amount)}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="px-8 py-5 bg-gray-50 border-t border-gray-100">
          <div className="flex items-center justify-between text-xs text-gray-400">
            <div>
              <p className="font-medium text-gray-500 mb-0.5">Thank you for choosing Sahara Hospital</p>
              <p>This is a computer-generated invoice and does not require a signature.</p>
            </div>
            <div className="text-right">
              <p>Open 24 Hours · 7 Days a Week</p>
              <p>info@saharahospital.com</p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}